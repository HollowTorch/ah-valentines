
import { prisma } from '../utils/prisma.js';
import {
  MatchStatus,
  MatchmakingRequestStatus,
  PreferredGender,
  Gender,
  Prisma,
} from '@prisma/client';

type Candidate = {
  id: string;
  user: {
    id: string;
    matchingPreference: {
      age: number;
      gender: Gender;
      preferredGender: PreferredGender;
      minAge: number;
      maxAge: number;
    } | null;
    profile: {
      interests: string[];
    } | null;
  };
};

function acceptsGender(
  preference: PreferredGender,
  gender: Gender,
): boolean {
  if (preference === PreferredGender.EVERYONE) return true;
  if (preference === PreferredGender.MEN) return gender === Gender.MALE;
  return gender === Gender.FEMALE;
}

function isMutuallyCompatible(a: Candidate, b: Candidate): boolean {
  const prefA = a.user.matchingPreference;
  const prefB = b.user.matchingPreference;

  if (!prefA || !prefB) return false;

  return (
    prefB.age >= prefA.minAge &&
    prefB.age <= prefA.maxAge &&
    prefA.age >= prefB.minAge &&
    prefA.age <= prefB.maxAge &&
    acceptsGender(prefA.preferredGender, prefB.gender) &&
    acceptsGender(prefB.preferredGender, prefA.gender)
  );
}

function getSharedInterests(a: Candidate, b: Candidate): string[] {
  const interestsA = a.user.profile?.interests ?? [];
  const interestsB = new Set(
    (b.user.profile?.interests ?? []).map((interest) =>
      interest.trim().toLowerCase(),
    ),
  );

  return interestsA.filter((interest) =>
    interestsB.has(interest.trim().toLowerCase()),
  );
}

export async function runMatching(
  eventId?: string,
): Promise<{ matched: number; unmatched: number }> {
  const settings = await prisma.eventSettings.findUnique({
    where: { id: 'singleton' },
  });

  if (!settings?.matchingEnabled) {
    throw new Error('Matching is not currently enabled');
  }

  const maxMatches = Math.max(1, settings.maxMatchesPerUser);

  const requests = await prisma.matchmakingRequest.findMany({
    where: {
      status: MatchmakingRequestStatus.PENDING,
      user: {
        isSuspended: false,
        matchingPreference: { isNot: null },
      },
    },
    include: {
      user: {
        include: {
          matchingPreference: true,
          profile: { select: { interests: true } },
        },
      },
    },
    orderBy: { createdAt: 'asc' },
  });

  const candidates: Candidate[] = requests.map((request) => ({
    id: request.id,
    user: request.user,
  }));

  if (candidates.length < 2) {
    return { matched: 0, unmatched: candidates.length };
  }

  const userIds = candidates.map((candidate) => candidate.user.id);

  const activeMatches = await prisma.match.findMany({
    where: {
      status: { in: [MatchStatus.PENDING, MatchStatus.ACTIVE] },
      OR: [
        { user1Id: { in: userIds } },
        { user2Id: { in: userIds } },
      ],
    },
    select: { user1Id: true, user2Id: true },
  });

  const matchCounts = new Map<string, number>();

  for (const match of activeMatches) {
    matchCounts.set(
      match.user1Id,
      (matchCounts.get(match.user1Id) ?? 0) + 1,
    );
    matchCounts.set(
      match.user2Id,
      (matchCounts.get(match.user2Id) ?? 0) + 1,
    );
  }

  const eligibleCandidates = candidates.filter(
    (candidate) =>
      (matchCounts.get(candidate.user.id) ?? 0) < maxMatches,
  );

  if (eligibleCandidates.length < 2) {
    return { matched: 0, unmatched: eligibleCandidates.length };
  }

  const eligibleIds = eligibleCandidates.map(
    (candidate) => candidate.user.id,
  );

  const blocks = await prisma.block.findMany({
    where: {
      OR: [
        { blockerId: { in: eligibleIds } },
        { blockedId: { in: eligibleIds } },
      ],
    },
    select: { blockerId: true, blockedId: true },
  });

  const blockedPairs = new Set(
    blocks.map((block) => `${block.blockerId}:${block.blockedId}`),
  );

  const previousMatches = await prisma.match.findMany({
    where: {
      OR: [
        { user1Id: { in: eligibleIds } },
        { user2Id: { in: eligibleIds } },
      ],
    },
    select: { user1Id: true, user2Id: true },
  });

  const previousPairs = new Set(
    previousMatches.map((match) =>
      [match.user1Id, match.user2Id].sort().join(':'),
    ),
  );

  const remaining = [...eligibleCandidates];
  let matchedUsers = 0;

  while (remaining.length >= 2) {
    const first = remaining.shift()!;
    const firstId = first.user.id;

    const possiblePartners = remaining
      .filter((candidate) => {
        const secondId = candidate.user.id;
        const pairKey = [firstId, secondId].sort().join(':');

        return (
          !blockedPairs.has(`${firstId}:${secondId}`) &&
          !blockedPairs.has(`${secondId}:${firstId}`) &&
          !previousPairs.has(pairKey) &&
          isMutuallyCompatible(first, candidate)
        );
      })
      .map((candidate) => ({
        candidate,
        shared: getSharedInterests(first, candidate),
        tieBreaker: Math.random(),
      }))
      .sort(
        (a, b) =>
          b.shared.length - a.shared.length ||
          a.tieBreaker - b.tieBreaker,
      );

    if (possiblePartners.length === 0) continue;

    const best = possiblePartners[0];
    const second = best.candidate;
    const secondId = second.user.id;
    const sharedInterests = best.shared;

    const compatibilityScore = Math.min(
      100,
      50 + sharedInterests.length * 10,
    );

    const matchReasons = [
      'Both users meet each other’s age preferences.',
      'Both users meet each other’s gender preferences.',
      sharedInterests.length > 0
        ? `Shared interests: ${sharedInterests.join(', ')}.`
        : 'Both users meet the selected preferences; explore interests together.',
    ];

    await prisma.$transaction(async (tx) => {
      const match = await tx.match.create({
        data: {
          user1Id: firstId,
          user2Id: secondId,
          status: MatchStatus.PENDING,
          user1Accepted: false,
          user2Accepted: false,
          compatibilityScore,
          sharedInterests,
          matchReasons,
        },
      });

      await tx.matchmakingRequest.updateMany({
        where: {
          id: { in: [first.id, second.id] },
          status: MatchmakingRequestStatus.PENDING,
        },
        data: { status: MatchmakingRequestStatus.MATCHED },
      });

      await tx.notification.createMany({
        data: [
          {
            userId: firstId,
            type: 'MATCH_REQUEST',
            title: 'You have a new match!',
            message:
              'You have been matched with someone. View their profile and accept or decline the match.',
            matchId: match.id,
          },
          {
            userId: secondId,
            type: 'MATCH_REQUEST',
            title: 'You have a new match!',
            message:
              'You have been matched with someone. View their profile and accept or decline the match.',
            matchId: match.id,
          },
        ],
      });
    });

    previousPairs.add([firstId, secondId].sort().join(':'));

    const partnerIndex = remaining.findIndex(
      (candidate) => candidate.user.id === secondId,
    );

    if (partnerIndex !== -1) {
      remaining.splice(partnerIndex, 1);
    }

    matchedUsers += 2;
  }

  return {
    matched: matchedUsers,
    unmatched: eligibleCandidates.length - matchedUsers,
  };
}

export async function respondToMatch(
  matchId: string,
  userId: string,
  accept: boolean,
) {
  return prisma.$transaction(
    async (tx) => {
      const match = await tx.match.findUnique({
        where: { id: matchId },
      });

      if (!match) {
        throw new Error('Match not found');
      }

      if (
        match.user1Id !== userId &&
        match.user2Id !== userId
      ) {
        throw new Error('Not authorized to respond to this match');
      }

      if (match.status !== MatchStatus.PENDING) {
        throw new Error('This match is no longer pending');
      }

      const isUser1 = match.user1Id === userId;
      const partnerId = isUser1 ? match.user2Id : match.user1Id;

      if (!accept) {
        const endedMatch = await tx.match.update({
          where: { id: matchId },
          data: {
            status: MatchStatus.ENDED,
            endedAt: new Date(),
            endedBy: userId,
            endReason: 'Match declined by user',
          },
        });

        await tx.notification.create({
          data: {
            userId: partnerId,
            type: 'MATCH_DECLINED',
            title: 'Match request declined',
            message:
              'The other person declined this match request.',
            matchId,
          },
        });

        return {
          match: endedMatch,
          accepted: false,
          activated: false,
          message: 'Match declined successfully',
        };
      }

      const user1Accepted = isUser1
        ? true
        : match.user1Accepted;

      const user2Accepted = isUser1
        ? match.user2Accepted
        : true;

      const bothAccepted = user1Accepted && user2Accepted;

      const updatedMatch = await tx.match.update({
        where: { id: matchId },
        data: {
          user1Accepted,
          user2Accepted,
          status: bothAccepted
            ? MatchStatus.ACTIVE
            : MatchStatus.PENDING,
        },
      });

      if (bothAccepted) {
        await tx.notification.createMany({
          data: [
            {
              userId: match.user1Id,
              type: 'MATCH_CONFIRMED',
              title: 'Your match is confirmed!',
              message:
                'Both of you accepted the match. You can now send a chat request.',
              matchId,
            },
            {
              userId: match.user2Id,
              type: 'MATCH_CONFIRMED',
              title: 'Your match is confirmed!',
              message:
                'Both of you accepted the match. You can now send a chat request.',
              matchId,
            },
          ],
        });
      } else {
        await tx.notification.create({
          data: {
            userId: partnerId,
            type: 'MATCH_ACCEPTED',
            title: 'Your match accepted!',
            message:
              'The other person accepted your match request. Accept it too to confirm the match.',
            matchId,
          },
        });
      }

      return {
        match: updatedMatch,
        accepted: true,
        activated: bothAccepted,
        message: bothAccepted
          ? 'Both users accepted. Match is now active.'
          : 'You accepted the match. Waiting for the other person.',
      };
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    },
  );
}

export async function resetAllMatches(): Promise<number> {
  const result = await prisma.match.updateMany({
    where: {
      status: { in: [MatchStatus.PENDING, MatchStatus.ACTIVE] },
    },
    data: {
      status: MatchStatus.ENDED,
      endedAt: new Date(),
      endReason: 'Admin reset',
    },
  });

  return result.count;
}

export async function getUserMatch(userId: string) {
  return prisma.match.findFirst({
    where: {
      OR: [{ user1Id: userId }, { user2Id: userId }],
      status: { in: [MatchStatus.PENDING, MatchStatus.ACTIVE] },
    },
    include: {
      user1: { select: { id: true, username: true, profile: true } },
      user2: { select: { id: true, username: true, profile: true } },
    },
  });
}

export async function getMatchById(matchId: string) {
  return prisma.match.findUnique({
    where: { id: matchId },
    include: {
      user1: {
        select: {
          id: true,
          username: true,
          displayName: true,
          profile: true,
        },
      },
      user2: {
        select: {
          id: true,
          username: true,
          displayName: true,
          profile: true,
        },
      },
    },
  });
}

export async function endMatch(
  matchId: string,
  userId: string,
  reason?: string,
) {
  const match = await prisma.match.findUnique({
    where: { id: matchId },
  });

  if (!match) throw new Error('Match not found');

  if (match.status === MatchStatus.ENDED) {
    throw new Error('Match already ended');
  }

  if (match.user1Id !== userId && match.user2Id !== userId) {
    throw new Error('Not authorized to end this match');
  }

  return prisma.match.update({
    where: { id: matchId },
    data: {
      status: MatchStatus.ENDED,
      endedAt: new Date(),
      endedBy: userId,
      endReason: reason || 'User ended conversation',
    },
  });
}

export async function activateMatch(matchId: string) {
  const match = await prisma.match.findUnique({
    where: { id: matchId },
  });

  if (!match) {
    throw new Error('Match not found');
  }

  if (!match.user1Accepted || !match.user2Accepted) {
    throw new Error('Both users must accept before activating a match');
  }

  if (match.status === MatchStatus.ENDED) {
    throw new Error('An ended match cannot be activated');
  }

  return prisma.match.update({
    where: { id: matchId },
    data: { status: MatchStatus.ACTIVE },
  });
}
