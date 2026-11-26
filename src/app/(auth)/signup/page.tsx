import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/auth-form";
import { getApiUrl } from "@/lib/api/config";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "회원가입" };

export default async function SignupPage() {
  if (await getCurrentUser()) redirect("/posts");
  return (
    <>
      <h1 className="auth-heading">회원가입</h1>
      <AuthForm mode="signup" available={Boolean(getApiUrl())} />
      <p className="auth-switch">
        이미 가입하셨나요? <Link href="/login">로그인</Link>
      </p>
    </>
  );
}
