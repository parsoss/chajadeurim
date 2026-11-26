import { Injectable } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { UsersRepository } from '../users/users.repository.js';
import type { AppUser } from '../users/user.js';
import { UploadsService } from '../posts/uploads.service.js';

@Injectable()
export class CredentialsService {
  constructor(
    private readonly users: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly uploads: UploadsService,
  ) {}

  async register(
    email: string,
    nickname: string,
    password: string,
  ): Promise<AppUser> {
    const passwordHash = await this.passwordHasher.hash(password);
    return this.users.create(email, nickname, passwordHash);
  }

  async verify(email: string, password: string): Promise<AppUser | null> {
    const found = await this.users.findCredentials(email);
    const valid = await this.passwordHasher.verify(
      password,
      found?.passwordHash,
    );
    if (!valid || !found) return null;

    if (this.passwordHasher.needsRehash(found.passwordHash)) {
      await this.users.updatePasswordHash(
        found.user.id,
        await this.passwordHasher.hash(password),
      );
    }
    return found.user;
  }

  async changePassword(
    user: AppUser,
    currentPassword: string,
    newPassword: string,
  ): Promise<boolean> {
    if (!(await this.verify(user.email, currentPassword))) return false;
    await this.users.updatePasswordHash(
      user.id,
      await this.passwordHasher.hash(newPassword),
    );
    return true;
  }

  async deleteAccount(user: AppUser, currentPassword: string): Promise<boolean> {
    if (!(await this.verify(user.email, currentPassword))) return false;
    const paths = await this.users.delete(user.id);
    await Promise.allSettled(paths.map((path) => this.uploads.remove(path)));
    return true;
  }
}
