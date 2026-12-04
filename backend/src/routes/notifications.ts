
import { FastifyInstance } from 'fastify';
import { prisma } from '../utils/prisma.js';
import { authMiddleware } from '../middleware/auth.js';

export async function notificationRoutes(fastify: FastifyInstance) {
  // Get the current user's notifications
  fastify.get('/', { preHandler: authMiddleware }, async (request) => {
    const userId = request.user!.userId;

    const notifications = await prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return { notifications };
  });

  // Get unread notification count
  fastify.get('/unread/count', { preHandler: authMiddleware }, async (request) => {
    const count = await prisma.notification.count({
      where: {
        userId: request.user!.userId,
        isRead: false,
      },
    });

    return { count };
  });

  // Mark one notification as read
  fastify.patch('/:notificationId/read', { preHandler: authMiddleware }, async (request, reply) => {
    const { notificationId } = request.params as {
      notificationId: string;
    };

    const result = await prisma.notification.updateMany({
      where: {
        id: notificationId,
        userId: request.user!.userId,
      },
      data: { isRead: true },
    });

    if (result.count === 0) {
      return reply.code(404).send({
        error: 'Notification not found',
      });
    }

    return { message: 'Notification marked as read' };
  });

  // Mark all notifications as read
  fastify.patch('/read-all', { preHandler: authMiddleware }, async (request) => {
    const result = await prisma.notification.updateMany({
      where: {
        userId: request.user!.userId,
        isRead: false,
      },
      data: { isRead: true },
    });

    return {
      message: 'All notifications marked as read',
      count: result.count,
    };
  });
}
