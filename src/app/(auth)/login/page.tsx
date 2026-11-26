import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/auth-form";
import { getApiUrl } from "@/lib/api/config";
import { getCurrentUser } from "@/lib/auth/session";
import { safeNextPath } from "@/lib/auth/redirect";

export const metadata: Metadata = { title: "로그인" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; verified?: string; reset?: string; passwordChanged?: string }>;
}) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  if (await getCurrentUser()) redirect(next);
  return (
    <>
      <h1 className="auth-heading">로그인</h1>
      {params.verified === "1" && (
        <p className="mb-5 rounded-xl bg-[#edf5ff] p-4 text-sm leading-6 text-primary" role="status">
          학교 이메일 인증이 완료됐습니다. 이제 로그인해 주세요.
        </p>
      )}
      {(params.reset === "1" || params.passwordChanged === "1") && (
        <p className="mb-5 rounded-xl bg-[#edf5ff] p-4 text-sm leading-6 text-primary" role="status">
          비밀번호가 변경됐습니다. 새 비밀번호로 로그인해 주세요.
        </p>
      )}
      <AuthForm mode="login" available={Boolean(getApiUrl())} next={next} />
      <p className="auth-switch">
        아직 계정이 없으신가요? <Link href="/signup">회원가입</Link>
      </p>
    </>
  );
}
