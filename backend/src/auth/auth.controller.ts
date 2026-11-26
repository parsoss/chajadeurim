import {
  Body,
  ConflictException,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  Patch,
  Post,
  Query,
  UnauthorizedException,
} from '@nestjs/common';
import {
  Authenticate,
  CurrentUser,
  EmailVerificationService,
  PasswordResetService,
  Public,
  SignInService,
} from '@nestjs/authentication';
import { hours, minutes, SkipThrottle, Throttle } from '@nestjs/throttler';
import { UsersRepository } from '../users/users.repository.js';
import type { AppUser } from '../users/user.js';
import {
  resendVerificationSchema,
  requestPasswordResetSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
  updateProfileSchema,
  changePasswordSchema,
  deleteAccountSchema,
  nicknameAvailabilitySchema,
  verifyEmailSchema,
  type ChangePasswordDto,
  type DeleteAccountDto,
  type NicknameAvailabilityDto,
  type ResendVerificationDto,
  type RequestPasswordResetDto,
  type ResetPasswordDto,
  type SignInDto,
  type SignUpDto,
  type UpdateProfileDto,
  type VerifyEmailDto,
} from './auth.schemas.js';
import { CredentialsService } from './credentials.service.js';

const accepted = {
  accepted: true,
  message:
    '가입 가능한 주소라면 인증 메일이 발송됩니다. 학교 메일함과 스팸함을 확인해 주세요.',
};

@Controller('auth')
export class AuthController {
  constructor(
    private readonly credentials: CredentialsService,
    private readonly users: UsersRepository,
    private readonly signInService: SignInService,
    private readonly emailVerification: EmailVerificationService,
    private readonly passwordReset: PasswordResetService,
  ) {}

  @Public()
  @SkipThrottle({ account: true })
  @Throttle({ default: { limit: 10, ttl: hours(1) } })
  @Post('sign-up')
  @HttpCode(202)
  async signUp(@Body({ schema: signUpSchema }) body: SignUpDto) {
    const existing = await this.users.findByEmail(body.email);
    if (existing) return accepted;
    if (!(await this.users.isNicknameAvailable(body.nickname))) {
      this.throwNicknameTaken();
    }

    try {
      const user = await this.credentials.register(
        body.email,
        body.nickname,
        body.password,
      );
      await this.emailVerification.send(user);
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        if (await this.users.findByEmail(body.email)) return accepted;
        this.throwNicknameTaken();
      }
      throw error;
    }
    return accepted;
  }

  @Public()
  @Throttle({
    default: { limit: 30, ttl: minutes(15) },
    account: { limit: 5, ttl: minutes(15) },
  })
  @Post('sign-in')
  @HttpCode(200)
  async signIn(@Body({ schema: signInSchema }) body: SignInDto) {
    const user = await this.credentials.verify(body.email, body.password);
    if (!user) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: '이메일 또는 비밀번호를 확인해 주세요.',
      });
    }
    if (!user.emailVerified) {
      throw new ForbiddenException({
        code: 'EMAIL_NOT_VERIFIED',
        message: '학교 이메일의 인증 링크를 먼저 눌러 주세요.',
      });
    }
    await this.signInService.signIn(user.id, { method: 'password' });
    return { user };
  }

  @Public()
  @Throttle({
    default: { limit: 10, ttl: hours(1) },
    account: { limit: 3, ttl: hours(1) },
  })
  @Post('email/verification')
  @HttpCode(202)
  async resendVerification(
    @Body({ schema: resendVerificationSchema }) body: ResendVerificationDto,
  ) {
    const user = await this.users.findByEmail(body.email);
    if (user && !user.emailVerified) await this.emailVerification.send(user);
    return accepted;
  }

  @Public()
  @SkipThrottle({ account: true })
  @Throttle({ default: { limit: 20, ttl: minutes(15) } })
  @Post('email/verify')
  @HttpCode(200)
  async verifyEmail(@Body({ schema: verifyEmailSchema }) body: VerifyEmailDto) {
    const verified = await this.emailVerification.verify(body.token);
    if (!verified) {
      throw new ForbiddenException({
        code: 'INVALID_VERIFICATION_LINK',
        message: '인증 링크가 만료되었거나 이미 사용되었습니다.',
      });
    }
    return { emailVerified: true };
  }

  @Public()
  @Throttle({
    default: { limit: 10, ttl: hours(1) },
    account: { limit: 3, ttl: hours(1) },
  })
  @Post('password/reset-request')
  @HttpCode(202)
  requestPasswordReset(
    @Body({ schema: requestPasswordResetSchema }) body: RequestPasswordResetDto,
  ) {
    this.passwordReset.request(body.email);
    return {
      accepted: true,
      message:
        '가입된 주소라면 비밀번호 재설정 메일이 발송됩니다. 메일함과 스팸함을 확인해 주세요.',
    };
  }

  @Public()
  @SkipThrottle({ account: true })
  @Throttle({ default: { limit: 20, ttl: minutes(15) } })
  @Post('password/reset')
  @HttpCode(200)
  async resetPassword(
    @Body({ schema: resetPasswordSchema }) body: ResetPasswordDto,
  ) {
    const result = await this.passwordReset.reset(body.token, body.password);
    if (!result) {
      throw new ForbiddenException({
        code: 'INVALID_PASSWORD_RESET_LINK',
        message: '재설정 링크가 만료되었거나 이미 사용되었습니다.',
      });
    }
    return { passwordReset: true };
  }

  @Public()
  @Post('sign-out')
  @HttpCode(204)
  async signOut(): Promise<void> {
    await this.signInService.signOut();
  }

  @Authenticate({ verifiedEmail: true })
  @Get('nickname/availability')
  async nicknameAvailability(
    @CurrentUser() user: AppUser,
    @Query({ schema: nicknameAvailabilitySchema })
    query: NicknameAvailabilityDto,
  ) {
    const current = query.nickname === user.nickname;
    return {
      available:
        current ||
        (await this.users.isNicknameAvailable(query.nickname, user.id)),
      current,
    };
  }

  @Authenticate({ verifiedEmail: true })
  @Get('me')
  me(@CurrentUser() user: AppUser) {
    return { user };
  }

  @Authenticate({ verifiedEmail: true })
  @Patch('me')
  async updateProfile(
    @CurrentUser() user: AppUser,
    @Body({ schema: updateProfileSchema }) body: UpdateProfileDto,
  ) {
    if (!(await this.users.isNicknameAvailable(body.nickname, user.id))) {
      this.throwNicknameTaken();
    }
    try {
      return { user: await this.users.updateNickname(user.id, body.nickname) };
    } catch (error) {
      if (isUniqueConstraintError(error)) this.throwNicknameTaken();
      throw error;
    }
  }

  @Authenticate({ verifiedEmail: true })
  @Post('password/change')
  @HttpCode(200)
  async changePassword(
    @CurrentUser() user: AppUser,
    @Body({ schema: changePasswordSchema }) body: ChangePasswordDto,
  ) {
    const changed = await this.credentials.changePassword(
      user,
      body.currentPassword,
      body.newPassword,
    );
    if (!changed) this.throwInvalidPassword();
    await this.signInService.signOutEverywhere(user.id);
    return { passwordChanged: true };
  }

  @Authenticate({ verifiedEmail: true })
  @Delete('me')
  @HttpCode(204)
  async deleteAccount(
    @CurrentUser() user: AppUser,
    @Body({ schema: deleteAccountSchema }) body: DeleteAccountDto,
  ): Promise<void> {
    if (!(await this.credentials.deleteAccount(user, body.currentPassword))) {
      this.throwInvalidPassword();
    }
  }

  private throwInvalidPassword(): never {
    throw new UnauthorizedException({
      code: 'INVALID_CURRENT_PASSWORD',
      message: '현재 비밀번호를 확인해 주세요.',
    });
  }

  private throwNicknameTaken(): never {
    throw new ConflictException({
      code: 'NICKNAME_TAKEN',
      message: '이미 사용 중인 닉네임입니다.',
    });
  }
}

function isUniqueConstraintError(error: unknown): boolean {
  return Boolean(
    error &&
    typeof error === 'object' &&
    'code' in error &&
    error.code === 'P2002',
  );
}
