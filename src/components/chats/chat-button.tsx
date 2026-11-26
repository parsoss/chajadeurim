"use client";

import { useActionState } from "react";
import { LoaderCircle, MessageCircle } from "lucide-react";
import { openChat, type ChatActionState } from "@/app/chats/actions";
import { Button } from "@/components/ui/button";

const initialChatActionState: ChatActionState = { status: "idle" };

export function ChatButton({ postId }: { postId: string }) {
  const [state, action, pending] = useActionState(openChat, initialChatActionState);
  return (
    <div className="post-chat-action">
      <form action={action}>
        <input type="hidden" name="postId" value={postId} />
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <MessageCircle aria-hidden="true" />}
          채팅하기
        </Button>
      </form>
      {state.status === "error" ? <p role="alert">{state.message}</p> : null}
    </div>
  );
}
