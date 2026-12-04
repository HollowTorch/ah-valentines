
import { prisma } from '../utils/prisma.js';
import { ReportStatus, MatchStatus } from '@prisma/client';

export async function getStats() {
  const [
    totalUsers,
    activeUsers,
    suspendedUsers,
    totalMatches,
    activeMatches,
    pendingMatches,
    totalMessages,
    messagesLast24h,
    pendingReports,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { isSuspended: false } }),
    prisma.user.count({ where: { isSuspended: true } }),
    prisma.match.count(),
    prisma.match.count({ where: { status: MatchStatus.ACTIVE } }),
    prisma.match.count({ where: { status: MatchStatus.PENDING } }),
    prisma.message.count(),
    prisma.message.count({
      where: { createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
    }),
    prisma.report.count({ where: { status: ReportStatus.PENDING } }),
  ]);

  return {
    totalUsers,
    activeUsers,
    suspendedUsers,
    totalMatches,
    activeMatches,
    pendingMatches,
    totalMessages,
    messagesLast24h,
    pendingReports,
  };
}

export async function getUsers(filters: {
  page: number;
  limit: number;
  search?: string;
  status?: string;
}) {
  const where: any = {};

  if (filters.search) {
    where.OR = [
      { username: { contains: filters.search, mode: 'insensitive' } },
      { email: { contains: filters.search, mode: 'insensitive' } },
    ];
  }

  if (filters.status === 'active') where.isSuspended = false;
  if (filters.status === 'suspended') where.isSuspended = true;

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        username: true,
        email: true,
        displayName: true,
        isAdmin: true,
        isSuspended: true,
        suspendedAt: true,
        suspendedReason: true,
        createdAt: true,
        profile: {
          select: {
            avatarUrl: true,
          },
        },
        _count: {
          select: {
            matchesAsUser1: true,
            matchesAsUser2: true,
            sentRequests: true,
            messages: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: (filters.page - 1) * filters.limit,
      take: filters.limit,
    }),
    prisma.user.count({ where }),
  ]);

  return { users, total, page: filters.page, limit: filters.limit };
}

export async function getUserDetails(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    include: {
      profile: true,
      matchesAsUser1: { include: { user2: { select: { id: true, username: true } } } },
      matchesAsUser2: { include: { user1: { select: { id: true, username: true } } } },
      sentRequests: { include: { toUser: { select: { id: true, username: true } } } },
      receivedRequests: { include: { fromUser: { select: { id: true, username: true } } } },
      blocks: { include: { blocked: { select: { id: true, username: true } } } },
      blockedBy: { include: { blocker: { select: { id: true, username: true } } } },
      reports: { include: { reported: { select: { id: true, username: true } } } },
      reportedIn: { include: { reporter: { select: { id: true, username: true } } } },
    },
  });
}

export async function suspendUser(userId: string, adminId: string, reason: string) {
  return prisma.user.update({
    where: { id: userId },
    data: { isSuspended: true, suspendedAt: new Date(), suspendedReason: reason },
  });
}

export async function unsuspendUser(userId: string) {
  return prisma.user.update({
    where: { id: userId },
    data: { isSuspended: false, suspendedAt: null, suspendedReason: null },
  });
}

export async function getMatches(filters: {
  page: number;
  limit: number;
  status?: string;
}) {
  const where: any = {};

  if (filters.status && filters.status !== 'all') {
    where.status = filters.status;
  }

  const [matches, total] = await Promise.all([
    prisma.match.findMany({
      where,
      include: {
        user1: { select: { id: true, username: true, email: true, displayName: true } },
        user2: { select: { id: true, username: true, email: true, displayName: true } },
      },
      orderBy: { matchedAt: 'desc' },
      skip: (filters.page - 1) * filters.limit,
      take: filters.limit,
    }),
    prisma.match.count({ where }),
  ]);

  return { matches, total, page: filters.page, limit: filters.limit };
}

export async function endMatchAdmin(matchId: string, adminId: string, reason: string) {
  return prisma.match.update({
    where: { id: matchId },
    data: {
      status: MatchStatus.ENDED,
      endedAt: new Date(),
      endedBy: adminId,
      endReason: reason,
    },
  });
}

export async function getSettings() {
  let settings = await prisma.eventSettings.findUnique({ where: { id: 'singleton' } });

  if (!settings) {
    settings = await prisma.eventSettings.create({ data: { id: 'singleton' } });
  }

  return settings;
}

export async function updateSettings(data: {
  registrationOpen?: boolean;
  matchingEnabled?: boolean;
  maxMatchesPerUser?: number;
  chatRequestExpiry?: number;
}) {
  return prisma.eventSettings.upsert({
    where: { id: 'singleton' },
    create: { id: 'singleton', ...data },
    update: data,
  });
}
