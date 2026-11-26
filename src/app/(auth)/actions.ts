"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getApiUrl } from "@/lib/api/config";
import { apiRequest } from "@/lib/api/server";
import { authErrorMessage } from "@/lib/auth/errors";
import {
  applySessionCookie,
  clearSessionCookie,
  sessionCookieHeader,
} from "@/lib/auth/cookies";
import { safeNextPath } from "@/lib/auth/redirect";
import {
  emailSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
  type AuthActionState,
} from "@/lib/auth/validation";

const configurationError: AuthActionState = {
  status: "error",
  message:
    "인증 서비스 설정이 아직 완료되지 않았습니다. 설정 후 다시 이용해 주세요.",
};
const connectionError: AuthActionState = {
  status: "error",
  message: "인증 서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.",
};

function postJson(path: `/${string}`, body: unknown): Promise<Response> {
  return apiRequest(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function signUp(
  _previous: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = signupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success)
    return {
      status: "error",
      errors: parsed.error.flatten().fieldErrors,
      message: "입력한 정보를 확인해 주세요.",
    };
  if (!getApiUrl()) return configurationError;

  try {
    const response = await postJson("/auth/sign-up", {
      email: parsed.data.email,
      nickname: parsed.data.nickname,
      password: parsed.data.password,
    });
    if (!response.ok) {
      return {
        status: "error",
        message: await authErrorMessage(response),
      };
    }
    return {
      status: "success",
      message:
        "인증 메일이 발송되었습니다. 메일이 보이지 않으면 스팸함을 확인해 주세요.",
    };
  } catch {
    return connectionError;
  }
}

export async function signIn(
  _previous: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success)
    return {
      status: "error",
      errors: parsed.error.flatten().fieldErrors,
      message: "입력한 정보를 확인해 주세요.",
    };
  if (!getApiUrl()) return configurationError;

  try {
    const response = await postJson("/auth/sign-in", parsed.data);
    if (!response.ok)
      return {
        status: "error",
        message: await authErrorMessage(response),
      };
    if (!(await applySessionCookie(response))) {
      return {
        status: "error",
        message: "로그인 세션을 만들지 못했습니다. 다시 시도해 주세요.",
      };
    }
  } catch {
    return connectionError;
  }
  revalidatePath("/", "layout");
  redirect(safeNextPath(formData.get("next")));
}

export async function resendConfirmation(
  _previous: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = emailSchema.safeParse(formData.get("email"));
  if (!parsed.success)
    return {
      status: "error",
      errors: { email: parsed.error.issues.map((issue) => issue.message) },
    };
  if (!getApiUrl()) return configurationError;
  try {
    const response = await postJson("/auth/email/verification", {
      email: parsed.data,
    });
    if (!response.ok)
      return {
        status: "error",
        message: await authErrorMessage(response),
      };
    return {
      status: "success",
      message:
        "인증 메일이 발송되었습니다. 메일이 보이지 않으면 스팸함을 확인해 주세요.",
    };
  } catch {
    return connectionError;
  }
}

export async function requestPasswordReset(
  _previous: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = emailSchema.safeParse(formData.get("email"));
  if (!parsed.success)
    return {
      status: "error",
      errors: { email: parsed.error.issues.map((issue) => issue.message) },
    };
  if (!getApiUrl()) return configurationError;
  try {
    const response = await postJson("/auth/password/reset-request", {
      email: parsed.data,
    });
    if (!response.ok)
      return { status: "error", message: await authErrorMessage(response) };
    return {
      status: "success",
      message:
        "가입된 주소라면 재설정 메일이 발송됩니다. 메일함과 스팸함을 확인해 주세요.",
    };
  } catch {
    return connectionError;
  }
}

export async function resetPassword(
  _previous: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = resetPasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success)
    return {
      status: "error",
      errors: parsed.error.flatten().fieldErrors,
      message: "입력한 정보를 확인해 주세요.",
    };
  if (!getApiUrl()) return configurationError;
  try {
    const response = await postJson("/auth/password/reset", {
      token: parsed.data.token,
      password: parsed.data.password,
    });
    if (!response.ok)
      return { status: "error", message: await authErrorMessage(response) };
  } catch {
    return connectionError;
  }
  redirect("/login?reset=1");
}

export async function signOut(): Promise<AuthActionState> {
  if (!getApiUrl()) return configurationError;
  try {
    const cookie = await sessionCookieHeader();
    const response = await apiRequest("/auth/sign-out", {
      method: "POST",
      headers: cookie ? { Cookie: cookie } : undefined,
    });
    if (!response.ok)
      return {
        status: "error",
        message: "로그아웃하지 못했습니다. 다시 시도해 주세요.",
      };
    await clearSessionCookie();
  } catch {
    return connectionError;
  }
  revalidatePath("/", "layout");
  redirect("/");
}
