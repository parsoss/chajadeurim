import {
  changePasswordSchema,
  deleteAccountSchema,
  nicknameAvailabilitySchema,
  requestPasswordResetSchema,
  resetPasswordSchema,
  updateProfileSchema,
} from './auth.schemas.js';

describe('account schemas', () => {
  it('accepts KAIST addresses for password reset only', () => {
    expect(
      requestPasswordResetSchema.safeParse({ email: 'user@kaist.ac.kr' })
        .success,
    ).toBe(true);
    expect(
      requestPasswordResetSchema.safeParse({ email: 'user@example.com' })
        .success,
    ).toBe(false);
  });

  it('applies password strength rules to reset and change requests', () => {
    expect(
      resetPasswordSchema.safeParse({
        token: 'token',
        password: 'StrongPassword123',
      }).success,
    ).toBe(true);
    expect(
      changePasswordSchema.safeParse({
        currentPassword: 'current',
        newPassword: 'short',
      }).success,
    ).toBe(false);
  });

  it('validates profile and account deletion input', () => {
    expect(updateProfileSchema.safeParse({ nickname: ' 카이스트인 ' }).success).toBe(
      true,
    );
    expect(updateProfileSchema.safeParse({ nickname: '<script>' }).success).toBe(
      false,
    );
    expect(
      nicknameAvailabilitySchema.safeParse({ nickname: '새 닉네임' }).success,
    ).toBe(true);
    expect(
      deleteAccountSchema.safeParse({ currentPassword: 'current' }).success,
    ).toBe(true);
  });
});
