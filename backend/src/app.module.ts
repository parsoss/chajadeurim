import { Module, StandardSchemaValidationPipe } from '@nestjs/common';
import { APP_GUARD, APP_PIPE } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthenticationModule } from '@nestjs/authentication';
import { LogMailTransport, MailModule, SmtpTransport } from '@nestjs/mail';
import { ThrottlerGuard, ThrottlerModule, minutes } from '@nestjs/throttler';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { validateEnvironment } from './config/environment.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { accountEmail, accountTracker } from './auth/account-email.js';
import { PostsModule } from './posts/posts.module.js';
import { ChatsModule } from './chats/chats.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnvironment,
    }),
    PrismaModule,
    MailModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const smtpUrl = config.get<string>('SMTP_URL');
        return {
          transport: smtpUrl
            ? new SmtpTransport({ url: smtpUrl })
            : new LogMailTransport({ body: true }),
          from: config.getOrThrow<string>('MAIL_FROM'),
        };
      },
    }),
    AuthenticationModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const webUrl = config.getOrThrow<string>('WEB_URL');
        return {
          session: {
            cookieName: '__Host-chaja-session',
            absoluteTtl: '14d' as const,
            idleTtl: '3d' as const,
            trustedOrigins: [webUrl],
            metadata: (request: {
              headers: Record<string, string | string[] | undefined>;
              ip?: string;
            }) => ({
              userAgent: request.headers['user-agent'] ?? '',
              ip: request.ip ?? '',
            }),
          },
          emailVerification: {
            url: `${webUrl}/auth/confirm`,
            ttl: '24h' as const,
          },
          passwordReset: {
            url: `${webUrl}/reset-password`,
            ttl: '1h' as const,
          },
        };
      },
    }),
    ThrottlerModule.forRoot([
      { name: 'default', ttl: minutes(1), limit: 100 },
      {
        name: 'account',
        ttl: minutes(15),
        limit: 5,
        skipIf: (context) => !accountEmail(context.switchToHttp().getRequest()),
        getTracker: (request) => accountTracker(request),
      },
    ]),
    AuthModule,
    PostsModule,
    ChatsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_PIPE, useValue: new StandardSchemaValidationPipe() },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
