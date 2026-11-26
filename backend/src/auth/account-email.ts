import { normalizeIp } from '@nestjs/throttler';

type RequestLike = { body?: { email?: unknown }; ip?: string };

export function accountEmail(request: RequestLike): string {
  const email = request.body?.email;
  return typeof email === 'string'
    ? email.trim().normalize('NFC').toLowerCase()
    : '';
}

export function accountTracker(request: RequestLike): string {
  return `${accountEmail(request)}|${normalizeIp(request.ip ?? '')}`;
}
