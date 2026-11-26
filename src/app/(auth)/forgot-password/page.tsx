import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/auth-form";
import { getApiUrl } from "@/lib/api/config";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "비밀번호 찾기" };

export default async function ForgotPasswordPage() {
  if (await getCurrentUser()) redirect("/account");
  return (
    <>
      <h1 className="auth-heading">비밀번호 찾기</h1>
      <p className="auth-description">
        가입한 KAIST 이메일로 재설정 링크를 보내드려요.
      </p>
      <AuthForm mode="forgot" available={Boolean(getApiUrl())} />
    </>
  );
}
