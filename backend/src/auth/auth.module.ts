import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module.js';
import { PostsModule } from '../posts/posts.module.js';
import { AuthController } from './auth.controller.js';
import { CredentialsService } from './credentials.service.js';
import {
  EmailVerificationMailer,
  VerifyEmailMail,
} from './email-verification.mailer.js';
import {
  PasswordResetMail,
  PasswordResetMailer,
} from './password-reset.mailer.js';
import { PrismaAuthenticationStore } from './prisma-authentication.store.js';
import { SessionAuth } from './session-auth.provider.js';
import './auth-types.js';

@Module({
  imports: [UsersModule, PostsModule],
  controllers: [AuthController],
  providers: [
    SessionAuth,
    CredentialsService,
    EmailVerificationMailer,
    VerifyEmailMail,
    PasswordResetMailer,
    PasswordResetMail,
    PrismaAuthenticationStore,
  ],
})
export class AuthModule {}
