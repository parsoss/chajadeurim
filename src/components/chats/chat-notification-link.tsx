"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MessageCircle } from "lucide-react";

export function ChatNotificationLink({
  initialCount,
}: {
  initialCount: number;
}) {
  const [count, setCount] = useState(initialCount);

  useEffect(() => {
    let active = true;
    async function refresh() {
      if (document.visibilityState === "hidden") return;
      const response = await fetch("/api/chats/unread", {
        cache: "no-store",
      }).catch(() => null);
      if (!response?.ok) return;
      const payload = (await response.json().catch(() => null)) as {
        count?: unknown;
      } | null;
      if (
        active &&
        typeof payload?.count === "number" &&
        Number.isInteger(payload.count) &&
        payload.count >= 0
      ) {
        setCount(payload.count);
      }
    }

    const interval = window.setInterval(refresh, 5000);
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  const label = count > 0 ? `읽지 않은 채팅 ${count}개` : "채팅";
  return (
    <Link
      href="/chats"
      className="header-action-button header-chat-button"
      aria-label={label}
      title={label}
    >
      <MessageCircle aria-hidden="true" />
      {count > 0 ? (
        <span className="header-chat-badge" aria-hidden="true">
          {count > 99 ? "99+" : count}
        </span>
      ) : null}
    </Link>
  );
}
