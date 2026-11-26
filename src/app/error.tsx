"use client";

import { WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusView } from "@/components/layout/status-view";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <StatusView
      icon={<WifiOff className="size-7" strokeWidth={1.6} aria-hidden="true" />}
      title="잠시 연결이 원활하지 않아요"
      description="화면을 불러오지 못했어요. 잠시 후 다시 시도해 주세요."
    >
      <Button className="h-12 rounded-xl px-6" onClick={reset}>
        다시 시도하기
      </Button>
    </StatusView>
  );
}
