"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, LoaderCircle, RotateCcw } from "lucide-react";
import { updatePostStatus, type PostActionState } from "@/app/posts/actions";
import { Button } from "@/components/ui/button";
import type { PostKind, PostStatus } from "@/lib/posts/types";

const initialState: PostActionState = { status: "idle" };

export function PostStatusButton({
  postId,
  kind,
  status,
}: {
  postId: string;
  kind: PostKind;
  status: PostStatus;
}) {
  const [state, action, pending] = useActionState(
    updatePostStatus,
    initialState,
  );
  const router = useRouter();
  const resolving = status === "open";
  const label = resolving
    ? kind === "lost"
      ? "찾았어요"
      : "전달했어요"
    : kind === "lost"
      ? "다시 찾기"
      : "다시 주인 찾기";
  const actionLabel = resolving
    ? kind === "lost"
      ? "찾은 상태로 변경"
      : "전달 완료 상태로 변경"
    : kind === "lost"
      ? "다시 찾는 중으로 변경"
      : "다시 주인 찾는 중으로 변경";

  useEffect(() => {
    if (state.status === "success") router.refresh();
  }, [router, state.status]);

  return (
    <div className="post-status-action">
      <form action={action}>
        <input type="hidden" name="postId" value={postId} />
        <input
          type="hidden"
          name="status"
          value={resolving ? "resolved" : "open"}
        />
        <Button
          type="submit"
          variant="outline"
          size="xs"
          className="post-status-toggle"
          aria-label={actionLabel}
          disabled={pending}
        >
          {pending ? (
            <LoaderCircle className="animate-spin" aria-hidden="true" />
          ) : resolving ? (
            <CheckCircle2 aria-hidden="true" />
          ) : (
            <RotateCcw aria-hidden="true" />
          )}
          {pending ? "변경 중" : label}
        </Button>
      </form>
      {state.status === "error" ? <p role="alert">{state.message}</p> : null}
    </div>
  );
}
