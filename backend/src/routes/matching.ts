
import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  Gender,
  PreferredGender,
  MatchmakingRequestStatus,
} from '@prisma/client';
import { prisma } from '../utils/prisma.js';
import {
  authMiddleware,
  adminMiddleware,
} from '../middleware/auth.js';
import {
  runMatching,
  resetAllMatches,
  getUserMatch,
  getMatchById,
  endMatch,
  respondToMatch,
} from '../services/matching.js';

const matchingPreferenceSchema = z.object({
  age: z.number().int().min(18).max(100),
  gender: z.nativeEnum(Gender),
  preferredGender: z.nativeEnum(PreferredGender),
  minAge: z.number().int().min(18).max(100),
  maxAge: z.number().int().min(18).max(100),
}).refine(
  (data) => data.minAge <= data.maxAge,
  {
    message: 'Minimum age cannot be greater than maximum age',
    path: ['minAge'],
  },
);

const matchResponseSchema = z.object({
  accept: z.boolean(),
});

export async function matchingRoutes(fastify: FastifyInstance) {
  // User: Get private matching preferences
  fastify.get('/preferences', { preHandler: authMiddleware }, async (request) => {
    const preferences = await prisma.matchingPreference.findUnique({
      where: { userId: request.user!.userId },
    });

    return { preferences };
  });

  // User: Create or update private matching preferences
  fastify.put('/preferences', { preHandler: authMiddleware }, async (request) => {
    const data = matchingPreferenceSchema.parse(request.body);
    const userId = request.user!.userId;

    const preferences = await prisma.matchingPreference.upsert({
      where: { userId },
      create: {
        userId,
        ...data,
      },
      update: data,
    });

    return {
      preferences,
      message: 'Matching preferences saved successfully',
    };
  });

  // User: Submit a matchmaking request and automatically run matching
  fastify.post('/request', { preHandler: authMiddleware }, async (request, reply) => {
    const userId = request.user!.userId;

    const settings = await prisma.eventSettings.findUnique({
      where: { id: 'singleton' },
    });

    if (!settings?.matchingEnabled) {
      return reply.code(403).send({
        error: 'Matching is not currently enabled',
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        isSuspended: true,
        matchingPreference: {
          select: { id: true },
        },
      },
    });

    if (!user) {
      return reply.code(404).send({ error: 'User not found' });
    }

    if (user.isSuspended) {
      return reply.code(403).send({ error: 'Your account is suspended' });
    }

    if (!user.matchingPreference) {
      return reply.code(400).send({
        error: 'Please complete your matching preferences before requesting a match',
      });
    }

    const existingMatch = await getUserMatch(userId);

    if (existingMatch) {
      return {
        match: existingMatch,
        message: 'You already have an active or pending match',
      };
    }

    await prisma.matchmakingRequest.upsert({
      where: { userId },
      create: { userId },
      update: { status: MatchmakingRequestStatus.PENDING },
    });

    const matchingResult = await runMatching();

    const [updatedRequest, match] = await Promise.all([
      prisma.matchmakingRequest.findUnique({
        where: { userId },
      }),
      getUserMatch(userId),
    ]);

    return {
      request: updatedRequest,
      match,
      matching: matchingResult,
      message: match
        ? 'A match has been found! Review their profile and respond to the match request.'
        : 'Your request is in the matchmaking queue. We will look for a compatible user when another person requests a match.',
    };
  });

  // User: View matchmaking request
  fastify.get('/request', { preHandler: authMiddleware }, async (request) => {
    const matchmakingRequest = await prisma.matchmakingRequest.findUnique({
      where: { userId: request.user!.userId },
    });

    return { request: matchmakingRequest };
  });

  // User: Cancel a pending matchmaking request
  fastify.delete('/request', { preHandler: authMiddleware }, async (request, reply) => {
    const result = await prisma.matchmakingRequest.updateMany({
      where: {
        userId: request.user!.userId,
        status: MatchmakingRequestStatus.PENDING,
      },
      data: {
        status: MatchmakingRequestStatus.CANCELLED,
      },
    });

    if (result.count === 0) {
      return reply.code(404).send({
        error: 'No pending matchmaking request found',
      });
    }

    return { message: 'Your matchmaking request has been cancelled' };
  });

  // User: Check current match
  fastify.get('/status', { preHandler: authMiddleware }, async (request) => {
    const match = await getUserMatch(request.user!.userId);
    return { match };
  });

  // User: Accept or decline a pending match
  fastify.post('/:matchId/respond', { preHandler: authMiddleware }, async (request, reply) => {
    const { matchId } = request.params as { matchId: string };

    const parsed = matchResponseSchema.safeParse(request.body);

    if (!parsed.success) {
      return reply.code(400).send({
        error: 'A boolean accept value is required',
      });
    }

    try {
      const result = await respondToMatch(
        matchId,
        request.user!.userId,
        parsed.data.accept,
      );

      return result;
    } catch (error) {
      const message = error instanceof Error
        ? error.message
        : 'Unable to respond to match';

      if (message === 'Match not found') {
        return reply.code(404).send({ error: message });
      }

      if (
        message === 'Not authorized to respond to this match' ||
        message === 'This match is no longer pending'
      ) {
        return reply.code(403).send({ error: message });
      }

      throw error;
    }
  });

  // Admin: Run matchmaking manually if needed
  fastify.post('/admin/run', { preHandler: adminMiddleware }, async () => {
    const result = await runMatching();

    return {
      ...result,
      message: `Matched ${result.matched} users, ${result.unmatched} unmatched`,
    };
  });

  // Admin: Reset all active and pending matches
  fastify.post('/admin/reset', { preHandler: adminMiddleware }, async () => {
    const count = await resetAllMatches();
    return { message: `Reset ${count} matches` };
  });

  // Get match by ID (only for participating users)
  fastify.get('/:matchId', { preHandler: authMiddleware }, async (request, reply) => {
    const { matchId } = request.params as { matchId: string };
    const match = await getMatchById(matchId);

    if (!match) {
      return reply.code(404).send({ match: null });
    }

    if (
      match.user1.id !== request.user!.userId &&
      match.user2.id !== request.user!.userId
    ) {
      return reply.code(403).send({
        error: 'You are not authorized to view this match',
      });
    }

    return { match };
  });

  // User: End a match
  fastify.post('/:matchId/end', { preHandler: authMiddleware }, async (request) => {
    const { matchId } = request.params as { matchId: string };
    const { reason } = (request.body ?? {}) as { reason?: string };

    const match = await endMatch(
      matchId,
      request.user!.userId,
      reason,
    );

    return { match };
  });
}
