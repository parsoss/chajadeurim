import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth/auth-form";
import { getApiUrl } from "@/lib/api/config";

export const metadata: Metadata = { title: "인증 메일 다시 받기" };

export default function ResendPage() {
  return (
    <>
      <h1 className="auth-heading">인증 메일 다시 받기</h1>
      <p className="auth-description">가입한 KAIST 이메일을 입력해 주세요.</p>
      <AuthForm mode="resend" available={Boolean(getApiUrl())} />
      <Link
        href="/login"
        className="mt-7 flex min-h-11 items-center justify-center text-[13px] font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
      >
        로그인으로 돌아가기
      </Link>
    </>
  );
}
