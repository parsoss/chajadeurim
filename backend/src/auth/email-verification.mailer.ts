import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  EmailVerificationHandler,
  type EmailVerificationLink,
} from '@nestjs/authentication';
import { html, Mailer, type Mailable } from '@nestjs/mail';
import { UsersRepository } from '../users/users.repository.js';

@Injectable()
export class VerifyEmailMail implements Mailable<EmailVerificationLink> {
  render(link: EmailVerificationLink) {
    return {
      subject: '찾아드림 학교 이메일 인증',
      html: html`
        <h1>찾아드림 이메일 인증</h1>
        <p>아래 버튼을 눌러 KAIST 이메일 인증을 완료해 주세요.</p>
        <p><a href="${link.url}">학교 이메일 인증하기</a></p>
        <p>이 링크는 24시간 동안 사용할 수 있습니다.</p>
        <p>가입을 요청하지 않았다면 이 메일을 무시해 주세요.</p>
      `,
      text: `찾아드림 이메일 인증\n\n아래 주소를 열어 KAIST 이메일 인증을 완료해 주세요.\n${link.url}\n\n이 링크는 24시간 동안 사용할 수 있습니다.`,
    };
  }
}

@Injectable()
export class EmailVerificationMailer extends EmailVerificationHandler {
  constructor(
    private readonly users: UsersRepository,
    private readonly mailer: Mailer,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerHandler('emailVerification', this);
  }

  async send(link: EmailVerificationLink): Promise<void> {
    await this.mailer.send(VerifyEmailMail, { to: link.email, data: link });
  }

  markVerified(userId: string, email: string): Promise<boolean> {
    return this.users.markEmailVerified(userId, email);
  }
}
