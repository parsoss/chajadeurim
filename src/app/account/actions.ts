"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { apiRequest } from "@/lib/api/server";
import { clearSessionCookie, sessionCookieHeader } from "@/lib/auth/cookies";
import { authErrorMessage } from "@/lib/auth/errors";
import {
  changePasswordSchema,
  nicknameSchema,
  type AuthActionState,
} from "@/lib/auth/validation";

async function credentials(): Promise<{ Cookie: string } | null> {
  const cookie = await sessionCookieHeader();
  return cookie ? { Cookie: cookie } : null;
}

export type NicknameAvailabilityState = AuthActionState & {
  nickname?: string;
};

export async function checkNicknameAvailability(
  _previous: NicknameAvailabilityState,
  formData: FormData,
): Promise<NicknameAvailabilityState> {
  const rawNickname = formData.get("nickname");
  const nickname = nicknameSchema.safeParse(rawNickname);
  if (!nickname.success) {
    return {
      status: "error",
      nickname:
        typeof rawNickname === "string" ? rawNickname.trim() : undefined,
      message: nickname.error.issues[0]?.message,
    };
  }

  const headers = await credentials();
  if (!headers) return { status: "error", message: "로그인이 필요합니다." };
  const query = new URLSearchParams({ nickname: nickname.data });
  const response = await apiRequest(`/auth/nickname/availability?${query}`, {
    headers,
  }).catch(() => null);
  if (!response?.ok) {
    return {
      status: "error",
      nickname: nickname.data,
      message: response
        ? await authErrorMessage(response)
        : "계정 서버에 연결하지 못했습니다.",
    };
  }

  const payload = (await response.json()) as {
    available?: unknown;
    current?: unknown;
  };
  if (typeof payload.available !== "boolean") {
    return {
      status: "error",
      nickname: nickname.data,
      message: "닉네임 확인 결과를 불러오지 못했습니다.",
    };
  }
  return {
    status: payload.available ? "success" : "error",
    nickname: nickname.data,
    message: payload.current
      ? "현재 사용 중인 닉네임입니다."
      : payload.available
        ? "사용할 수 있는 닉네임입니다."
        : "이미 사용 중인 닉네임입니다.",
  };
}

export async function updateProfile(
  _previous: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const nickname = nicknameSchema.safeParse(formData.get("nickname"));
  if (!nickname.success)
    return {
      status: "error",
      errors: { nickname: nickname.error.issues.map((issue) => issue.message) },
    };
  const headers = await credentials();
  if (!headers) return { status: "error", message: "로그인이 필요합니다." };
  const response = await apiRequest("/auth/me", {
    method: "PATCH",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ nickname: nickname.data }),
  }).catch(() => null);
  if (!response?.ok)
    return {
      status: "error",
      message: response
        ? await authErrorMessage(response)
        : "계정 서버에 연결하지 못했습니다.",
    };
  revalidatePath("/", "layout");
  return { status: "success", message: "닉네임을 변경했습니다." };
}

export async function changePassword(
  _previous: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = changePasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success)
    return {
      status: "error",
      errors: parsed.error.flatten().fieldErrors,
      message: "비밀번호를 확인해 주세요.",
    };
  const headers = await credentials();
  if (!headers) return { status: "error", message: "로그인이 필요합니다." };
  const response = await apiRequest("/auth/password/change", {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({
      currentPassword: parsed.data.currentPassword,
      newPassword: parsed.data.newPassword,
    }),
  }).catch(() => null);
  if (!response?.ok)
    return {
      status: "error",
      message: response
        ? await authErrorMessage(response)
        : "계정 서버에 연결하지 못했습니다.",
    };
  await clearSessionCookie();
  revalidatePath("/", "layout");
  redirect("/login?passwordChanged=1");
}

export async function deleteAccount(
  _previous: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = z
    .object({
      currentPassword: z.string().min(1, "현재 비밀번호를 입력해 주세요."),
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success)
    return {
      status: "error",
      errors: parsed.error.flatten().fieldErrors,
      message: "현재 비밀번호를 입력해 주세요.",
    };
  const headers = await credentials();
  if (!headers) return { status: "error", message: "로그인이 필요합니다." };
  const response = await apiRequest("/auth/me", {
    method: "DELETE",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ currentPassword: parsed.data.currentPassword }),
  }).catch(() => null);
  if (!response?.ok)
    return {
      status: "error",
      message: response
        ? await authErrorMessage(response)
        : "계정 서버에 연결하지 못했습니다.",
    };
  await clearSessionCookie();
  revalidatePath("/", "layout");
  redirect("/");
}
