import { z } from "zod";

const KAIST_EMAIL_MESSAGE = "@kaist.ac.kr 학교 이메일을 입력해 주세요.";

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, KAIST_EMAIL_MESSAGE)
  .email(KAIST_EMAIL_MESSAGE)
  .regex(/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@kaist\.ac\.kr$/, KAIST_EMAIL_MESSAGE);

export const passwordSchema = z
  .string()
  .min(12, "비밀번호는 12자 이상이어야 합니다.")
  .max(72, "비밀번호는 72자 이하여야 합니다.")
  .refine(
    (value) => new TextEncoder().encode(value).length <= 72,
    "비밀번호는 UTF-8 기준 72바이트 이하여야 합니다.",
  )
  .regex(/[a-zA-Z]/, "비밀번호에 영문을 포함해 주세요.")
  .regex(/[0-9]/, "비밀번호에 숫자를 포함해 주세요.");

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "비밀번호를 입력해 주세요.").max(256),
});

export const nicknameSchema = z
  .string()
  .trim()
  .min(2, "닉네임은 2자 이상이어야 합니다.")
  .max(20, "닉네임은 20자 이하여야 합니다.")
  .regex(
    /^[가-힣a-zA-Z0-9_ ]+$/,
    "닉네임은 한글, 영문, 숫자, 밑줄, 공백만 사용할 수 있습니다.",
  );

export const signupSchema = z
  .object({
    email: emailSchema,
    nickname: nicknameSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: "비밀번호가 일치하지 않습니다.",
    path: ["confirmPassword"],
  });

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, "재설정 링크를 확인해 주세요."),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: "비밀번호가 일치하지 않습니다.",
    path: ["confirmPassword"],
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "현재 비밀번호를 입력해 주세요."),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    message: "새 비밀번호가 일치하지 않습니다.",
    path: ["confirmPassword"],
  });

export type AuthActionState = {
  status: "idle" | "error" | "success";
  message?: string;
  errors?: Record<string, string[] | undefined>;
};

export const initialAuthState: AuthActionState = { status: "idle" };
