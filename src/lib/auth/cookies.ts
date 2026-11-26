import "server-only";

import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "__Host-chaja-session";

export async function sessionCookieHeader(): Promise<string | null> {
  const value = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  return value ? `${SESSION_COOKIE_NAME}=${value}` : null;
}

export async function applySessionCookie(response: Response): Promise<boolean> {
  const setCookie = response.headers.get("set-cookie");
  if (!setCookie) return false;

  const parts = setCookie.split(";").map((part) => part.trim());
  const separator = parts[0]?.indexOf("=") ?? -1;
  if (separator < 1) return false;

  const name = parts[0].slice(0, separator);
  const value = parts[0].slice(separator + 1);
  if (name !== SESSION_COOKIE_NAME || !value) return false;

  const attributes = new Map<string, string>();
  for (const part of parts.slice(1)) {
    const index = part.indexOf("=");
    attributes.set(
      (index === -1 ? part : part.slice(0, index)).toLowerCase(),
      index === -1 ? "" : part.slice(index + 1),
    );
  }

  const maxAge = Number(attributes.get("max-age"));
  await (await cookies()).set({
    name,
    value,
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    ...(Number.isSafeInteger(maxAge) && maxAge > 0 ? { maxAge } : {}),
  });
  return true;
}

export async function clearSessionCookie(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE_NAME);
}
