import type { AppUser } from '../users/user.js';

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: AppUser;
  }
}
