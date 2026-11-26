import { z } from 'zod';

export const chatIdSchema = z.uuid();
export const createChatSchema = z.object({ postId: z.uuid() }).strict();
export const createMessageSchema = z
  .object({ body: z.string().trim().min(1).max(2000) })
  .strict();

export type CreateChatDto = z.infer<typeof createChatSchema>;
export type CreateMessageDto = z.infer<typeof createMessageSchema>;
