import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { apiRequest } from "@/lib/api/server";
import { sessionCookieHeader } from "@/lib/auth/cookies";
import { emailSchema } from "@/lib/auth/validation";

export type AppUser = {
  id: string;
  email: string;
  nickname: string;
  emailVerified: boolean;
};

type AppSession = {
  user: AppUser;
  cookie: string;
};

export function isVerifiedKaistUser(user: AppUser): boolean {
  return Boolean(
    user.emailVerified && emailSchema.safeParse(user.email).success,
  );
}

export const getCurrentSession = cache(async (): Promise<AppSession | null> => {
  const cookie = await sessionCookieHeader();
  if (!cookie) return null;

  try {
    const response = await apiRequest("/auth/me", {
      headers: { Cookie: cookie },
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as { user?: AppUser };
    return payload.user && isVerifiedKaistUser(payload.user)
      ? { user: payload.user, cookie }
      : null;
  } catch {
    return null;
  }
});

export async function getCurrentUser(): Promise<AppUser | null> {
  return (await getCurrentSession())?.user ?? null;
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account");
  return user;
}
