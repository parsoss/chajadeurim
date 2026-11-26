import type { Metadata } from "next";
import Link from "next/link";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export const metadata: Metadata = { title: "비밀번호 재설정" };

export default async function ResetPasswordPage({
  searchParams,
}: PageProps<"/reset-password">) {
  const { token } = await searchParams;
  const resetToken = typeof token === "string" ? token : "";
  return (
    <>
      <h1 className="auth-heading">새 비밀번호 설정</h1>
      <p className="auth-description">
        계정에 사용할 새 비밀번호를 입력해 주세요.
      </p>
      {resetToken ? (
        <ResetPasswordForm token={resetToken} />
      ) : (
        <div className="space-y-5">
          <p className="rounded-xl bg-red-50 p-4 text-sm text-destructive">
            재설정 링크가 올바르지 않습니다.
          </p>
          <Link href="/forgot-password" className="text-sm text-primary underline">
            재설정 메일 다시 받기
          </Link>
        </div>
      )}
    </>
  );
}
