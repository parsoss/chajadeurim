import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { confirmEmail } from "./actions";
import { Button } from "@/components/ui/button";
import { StatusView } from "@/components/layout/status-view";

export const metadata: Metadata = { title: "학교 이메일 인증" };

export default async function ConfirmEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const token = (await searchParams).token;
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) redirect("/auth/error");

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
      title="학교 이메일을 인증할까요?"
    >
      <form action={confirmEmail}>
        <input type="hidden" name="token" value={token} />
        <Button type="submit" className="h-12 rounded-xl px-5">
          이메일 인증 완료하기
        </Button>
      </form>
    </StatusView>
  );
}
