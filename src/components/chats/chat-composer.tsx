"use client";

import { useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Send } from "lucide-react";
import { sendMessage, type ChatActionState } from "@/app/chats/actions";
import { Button } from "@/components/ui/button";

const initialChatActionState: ChatActionState = { status: "idle" };

export function ChatComposer({ roomId }: { roomId: string }) {
  const [state, action, pending] = useActionState(sendMessage, initialChatActionState);
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const interval = window.setInterval(() => router.refresh(), 5000);
    return () => window.clearInterval(interval);
  }, [router]);

  useEffect(() => {
    if (!pending && state.status === "idle") form.current?.reset();
  }, [pending, state.status]);

  return (
    <form ref={form} action={action} className="chat-composer">
      <input type="hidden" name="roomId" value={roomId} />
      <label>
        <span className="sr-only">메시지</span>
        <textarea name="body" maxLength={2000} required rows={2} placeholder="메시지를 입력해 주세요" />
      </label>
      <Button type="submit" disabled={pending} aria-label="메시지 보내기">
        {pending ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <Send aria-hidden="true" />}
        보내기
      </Button>
      {state.status === "error" ? <p role="alert">{state.message}</p> : null}
    </form>
  );
}
