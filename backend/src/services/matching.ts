
import { prisma } from '../utils/prisma.js';
import {
  MatchStatus,
  MatchmakingRequestStatus,
  PreferredGender,
  Gender,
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

    await prisma.$transaction([
      prisma.match.create({
        data: {
          user1Id: firstId,
          user2Id: secondId,
          status: MatchStatus.PENDING,
          compatibilityScore,
          sharedInterests,
          matchReasons,
        },
      }),
      prisma.matchmakingRequest.updateMany({
        where: {
          id: { in: [first.id, second.id] },
          status: MatchmakingRequestStatus.PENDING,
        },
        data: { status: MatchmakingRequestStatus.MATCHED },
      }),
    ]);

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
  return prisma.match.update({
    where: { id: matchId },
    data: { status: MatchStatus.ACTIVE },
  });
}
