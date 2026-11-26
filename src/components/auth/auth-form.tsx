"use client";

import { useActionState, useState, type ComponentProps } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Info,
  LoaderCircle,
} from "lucide-react";
import {
  requestPasswordReset,
  resendConfirmation,
  signIn,
  signUp,
} from "@/app/(auth)/actions";
import { initialAuthState } from "@/lib/auth/validation";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

type Mode = "login" | "signup" | "resend" | "forgot";

function Field({
  name,
  label,
  error,
  hint,
  type,
  ...props
}: ComponentProps<typeof Input> & {
  name: string;
  label: string;
  error?: string[];
  hint?: string;
}) {
  const [visible, setVisible] = useState(false);
  const isPassword = type === "password";
  return (
    <div className="space-y-2">
      <Label htmlFor={name} className="text-[13px] font-medium text-[#4e5968]">
        {label}
      </Label>
      <div className="auth-field">
        <Input
          id={name}
          name={name}
          type={isPassword && visible ? "text" : type}
          className={cn("auth-input", isPassword && "pr-14")}
          aria-invalid={Boolean(error?.length)}
          aria-describedby={
            error?.length ? `${name}-error` : hint ? `${name}-hint` : undefined
          }
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            className="password-toggle"
            onClick={() => setVisible(!visible)}
            aria-label={`${label} ${visible ? "숨기기" : "보기"}`}
            aria-pressed={visible}
          >
            {visible ? (
              <EyeOff className="size-[18px]" aria-hidden="true" />
            ) : (
              <Eye className="size-[18px]" aria-hidden="true" />
            )}
          </button>
        )}
      </div>
      {hint && !error?.length && (
        <p
          id={`${name}-hint`}
          className="text-[11px] leading-5 text-muted-foreground"
        >
          {hint}
        </p>
      )}
      {error?.length ? (
        <p id={`${name}-error`} className="text-xs leading-5 text-destructive">
          {error[0]}
        </p>
      ) : null}
    </div>
  );
}

export function AuthForm({
  mode,
  available,
  next = "/posts",
}: {
  mode: Mode;
  available: boolean;
  next?: string;
}) {
  const action =
    mode === "signup"
      ? signUp
      : mode === "resend"
        ? resendConfirmation
        : mode === "forgot"
          ? requestPasswordReset
          : signIn;
  const [state, formAction, pending] = useActionState(action, initialAuthState);
  const isSignup = mode === "signup";
  const isResend = mode === "resend";
  const isForgot = mode === "forgot";
  const label = isSignup
    ? "인증 메일 받고 시작하기"
    : isResend
      ? "인증 메일 다시 받기"
      : isForgot
        ? "재설정 메일 받기"
        : "로그인";

  if (state.status === "success") {
    return (
      <div className="space-y-6" role="status">
        <Image
          src="/images/dooray-app-icon.svg"
          alt="Dooray!"
          width={64}
          height={64}
          className="size-16 rounded-[18px]"
          unoptimized
        />
        <div>
          <h2 className="text-[23px] font-semibold tracking-tight">
            학교 메일함을 확인해 주세요
          </h2>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">
            {state.message}
          </p>
        </div>
        <Link
          href="/login"
          className={buttonVariants({ className: "auth-submit" })}
        >
          로그인으로 이동
          <ArrowRight className="size-4" />
        </Link>
        <Link
          href="/login"
          className="block min-h-11 text-center text-xs text-muted-foreground underline underline-offset-4"
        >
          로그인으로 돌아가기
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} noValidate className="space-y-5">
      {state.message && (
        <Alert
          variant="destructive"
          role="alert"
          className="rounded-xl border-0 bg-red-50 p-4"
        >
          <Info className="size-4" />
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      )}
      <fieldset disabled={pending || !available} className="space-y-[18px]">
        <legend className="sr-only">{label} 정보</legend>
        <input type="hidden" name="next" value={next} />
        <Field
          name="email"
          label="KAIST 이메일"
          type="email"
          placeholder="yourname@kaist.ac.kr"
          required
          maxLength={254}
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          error={state.errors?.email}
          hint="@kaist.ac.kr 학교 이메일만 사용할 수 있어요."
        />
        {isSignup && (
          <Field
            name="nickname"
            label="닉네임"
            placeholder="캠퍼스에서 사용할 이름"
            required
            minLength={2}
            maxLength={20}
            autoComplete="nickname"
            error={state.errors?.nickname}
            hint="한글, 영문, 숫자, 밑줄, 공백으로 2~20자"
          />
        )}
        {!isResend && !isForgot && (
          <Field
            name="password"
            label="비밀번호"
            type="password"
            placeholder={
              isSignup ? "영문과 숫자 포함 12자 이상" : "비밀번호를 입력해 주세요"
            }
            required
            autoComplete={isSignup ? "new-password" : "current-password"}
            maxLength={isSignup ? 72 : 256}
            error={state.errors?.password}
          />
        )}
        {isSignup && (
          <Field
            name="confirmPassword"
            label="비밀번호 확인"
            type="password"
            placeholder="비밀번호를 한 번 더 입력해 주세요"
            required
            autoComplete="new-password"
            maxLength={72}
            error={state.errors?.confirmPassword}
          />
        )}
        {!available && (
          <Alert className="form-notice">
            <Info className="size-3.5 text-muted-foreground" />
            <AlertTitle>인증 서비스 준비 중</AlertTitle>
            <AlertDescription>
              학교 이메일 연결 설정이 필요합니다. 준비가 완료되면 이용할 수
              있어요.
            </AlertDescription>
          </Alert>
        )}
        <Button
          type="submit"
          disabled={pending || !available}
          className="auth-submit mt-1"
          aria-busy={pending}
        >
          {pending ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : null}
          {pending
            ? "잠시만 기다려 주세요…"
            : !available
              ? "인증 서비스 준비 중"
              : label}
        </Button>
      </fieldset>
      {isSignup && (
        <p className="flex items-start justify-center gap-1.5 text-[11px] leading-5 text-muted-foreground">
          <Check className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          이메일 인증 후 이용할 수 있어요. 닉네임은 다른 구성원에게 표시돼요.
        </p>
      )}
      {!isSignup && !isResend && (
        <div className="flex min-h-11 items-center justify-center gap-4 text-xs text-muted-foreground">
          {!isForgot ? (
            <>
              <Link href="/forgot-password" className="hover:text-primary hover:underline">
                비밀번호를 잊으셨나요?
              </Link>
              <Link href="/resend-confirmation" className="hover:text-primary hover:underline">
                인증 메일 다시 받기
              </Link>
            </>
          ) : (
            <Link href="/login" className="hover:text-primary hover:underline">
              로그인으로 돌아가기
            </Link>
          )}
        </div>
      )}
    </form>
  );
}
