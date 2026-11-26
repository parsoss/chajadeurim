import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { StatusView } from "@/components/layout/status-view";

export const metadata: Metadata = { title: "이메일 인증 확인" };

export default function AuthErrorPage() {
  return (
    <StatusView
      icon={
        <Image
          src="/images/dooray-app-icon.svg"
          alt="Dooray!"
          width={68}
          height={68}
          className="size-[68px] rounded-[18px]"
          unoptimized
        />
      }
      title="인증 링크를 확인해 주세요"
      description="링크가 만료되었거나 이미 사용되었을 수 있어요. 이미 인증했다면 로그인하고, 아직이라면 인증 메일을 다시 받아 주세요."
    >
      <Link
        href="/resend-confirmation"
        className={buttonVariants({ className: "h-12 rounded-xl px-5" })}
      >
        인증 메일 다시 받기
      </Link>
      <Link
        href="/login"
        className={buttonVariants({
          variant: "outline",
          className: "h-12 rounded-xl px-5",
        })}
      >
        로그인
      </Link>
    </StatusView>
  );
}
