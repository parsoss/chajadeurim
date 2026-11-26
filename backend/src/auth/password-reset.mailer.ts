import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  PasswordResetHandler,
  type PasswordResetAccount,
  type PasswordResetLink,
} from '@nestjs/authentication';
import { html, Mailer, type Mailable } from '@nestjs/mail';
import { UsersRepository } from '../users/users.repository.js';

@Injectable()
export class PasswordResetMail implements Mailable<PasswordResetLink> {
  render(link: PasswordResetLink) {
    return {
      subject: '찾아드림 비밀번호 재설정',
      html: html`
        <h1>찾아드림 비밀번호 재설정</h1>
        <p>아래 버튼을 눌러 새 비밀번호를 설정해 주세요.</p>
        <p><a href="${link.url}">비밀번호 재설정하기</a></p>
        <p>이 링크는 1시간 동안 한 번만 사용할 수 있습니다.</p>
        <p>요청하지 않았다면 이 메일을 무시해 주세요.</p>
      `,
      text: `찾아드림 비밀번호 재설정\n\n아래 주소를 열어 새 비밀번호를 설정해 주세요.\n${link.url}\n\n이 링크는 1시간 동안 한 번만 사용할 수 있습니다.`,
    };
  }
}

@Injectable()
export class PasswordResetMailer extends PasswordResetHandler {
  constructor(
    private readonly users: UsersRepository,
    private readonly mailer: Mailer,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerHandler('passwordReset', this);
  }

  async findUser(email: string): Promise<PasswordResetAccount | null> {
    const result = await this.users.findCredentials(email);
    return result
      ? {
          id: result.user.id,
          email: result.user.email,
          passwordHash: result.passwordHash,
        }
      : null;
  }

  async send(link: PasswordResetLink): Promise<void> {
    await this.mailer.send(PasswordResetMail, { to: link.email, data: link });
  }

  updatePassword(userId: string, passwordHash: string): Promise<void> {
    return this.users.updatePasswordHash(userId, passwordHash);
  }
}
