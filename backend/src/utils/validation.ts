import { z } from 'zod';

export const registerSchema = z.object({
  username: z.string()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username must be at most 30 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),
  email: z.string().email('Invalid email address'),
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password too long'),
  displayName: z.string()
    .min(2, 'Display name must be at least 2 characters')
    .max(50, 'Display name must be at most 50 characters')
    .optional(),
});

export const loginSchema = z.object({
  username: z.string().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
});

export const profileUpdateSchema = z.object({
  bio: z.string().max(500, 'Bio must be at most 500 characters').optional(),
  interests: z.array(z.string().max(30)).max(10, 'Maximum 10 interests').optional(),
  avatarUrl: z.preprocess(
    (value) => value === '' ? undefined : value,
    z.string().url('Invalid avatar URL').optional()
  ),
});

export const chatRequestSchema = z.object({
  matchId: z.string().cuid('Invalid match ID'),
});

export const chatRequestResponseSchema = z.object({
  requestId: z.string().cuid('Invalid request ID'),
  accept: z.boolean(),
});

export const messageSchema = z.object({
  matchId: z.string().cuid('Invalid match ID'),
  content: z.string().min(1, 'Message cannot be empty').max(2000, 'Message too long'),
});

export const revealRequestSchema = z.object({
  matchId: z.string().cuid('Invalid match ID'),
});

export const revealResponseSchema = z.object({
  matchId: z.string().cuid('Invalid match ID'),
  consent: z.boolean(),
});

export const blockSchema = z.object({
  userId: z.string().cuid('Invalid user ID'),
  reason: z.string().max(200).optional(),
});

export const reportSchema = z.object({
  reportedUserId: z.string().cuid('Invalid user ID'),
  reason: z.enum(['HARASSMENT', 'INAPPROPRIATE_CONTENT', 'SPAM', 'FAKE_PROFILE', 'SAFETY_CONCERN', 'OTHER']),
  details: z.string().max(1000).optional(),
});

export const adminUserQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  search: z.string().optional(),
  status: z.enum(['all', 'active', 'suspended']).default('all'),
});

export const adminReportQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  status: z.enum(['all', 'PENDING', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED']).default('all'),
});

export const adminSettingsSchema = z.object({
  registrationOpen: z.boolean().optional(),
  matchingEnabled: z.boolean().optional(),
  maxMatchesPerUser: z.number().int().positive().max(10).optional(),
  chatRequestExpiry: z.number().int().positive().max(168).optional(), // max 1 week
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
export type ChatRequestInput = z.infer<typeof chatRequestSchema>;
export type ChatRequestResponseInput = z.infer<typeof chatRequestResponseSchema>;
export type MessageInput = z.infer<typeof messageSchema>;
export type RevealRequestInput = z.infer<typeof revealRequestSchema>;
export type RevealResponseInput = z.infer<typeof revealResponseSchema>;
export type BlockInput = z.infer<typeof blockSchema>;
export type ReportInput = z.infer<typeof reportSchema>;
export type AdminUserQueryInput = z.infer<typeof adminUserQuerySchema>;
export type AdminReportQueryInput = z.infer<typeof adminReportQuerySchema>;
export type AdminSettingsInput = z.infer<typeof adminSettingsSchema>;