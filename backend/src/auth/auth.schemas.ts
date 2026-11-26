import { z } from 'zod';

const kaistEmail = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .email()
  .regex(/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@kaist\.ac\.kr$/);

const passwordSchema = z
  .string()
  .min(12)
  .max(72)
  .refine((value) => new TextEncoder().encode(value).length <= 72)
  .regex(/[a-zA-Z]/)
  .regex(/[0-9]/);

const nicknameSchema = z
  .string()
  .trim()
  .min(2)
  .max(20)
  .regex(/^[가-힣a-zA-Z0-9_ ]+$/);

export const signUpSchema = z.object({
  email: kaistEmail,
  nickname: nicknameSchema,
  password: passwordSchema,
});

export const signInSchema = z.object({
  email: kaistEmail,
  password: z.string().min(1).max(256),
});

const emailRequestSchema = z.object({ email: kaistEmail });
const nicknameRequestSchema = z.object({ nickname: nicknameSchema });

export const resendVerificationSchema = emailRequestSchema;
export const verifyEmailSchema = z.object({
  token: z.string().min(1).max(512),
});
export const requestPasswordResetSchema = emailRequestSchema;
export const resetPasswordSchema = z.object({
  token: z.string().min(1).max(512),
  password: passwordSchema,
});
export const updateProfileSchema = nicknameRequestSchema;
export const nicknameAvailabilitySchema = nicknameRequestSchema;
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(256),
  newPassword: passwordSchema,
});
export const deleteAccountSchema = z.object({
  currentPassword: z.string().min(1).max(256),
});

export type SignUpDto = z.infer<typeof signUpSchema>;
export type SignInDto = z.infer<typeof signInSchema>;
export type ResendVerificationDto = z.infer<typeof resendVerificationSchema>;
export type VerifyEmailDto = z.infer<typeof verifyEmailSchema>;
export type RequestPasswordResetDto = z.infer<
  typeof requestPasswordResetSchema
>;
export type ResetPasswordDto = z.infer<typeof resetPasswordSchema>;
export type UpdateProfileDto = z.infer<typeof updateProfileSchema>;
export type NicknameAvailabilityDto = z.infer<
  typeof nicknameAvailabilitySchema
>;
export type ChangePasswordDto = z.infer<typeof changePasswordSchema>;
export type DeleteAccountDto = z.infer<typeof deleteAccountSchema>;
