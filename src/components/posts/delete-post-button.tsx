"use client";

import { useActionState } from "react";
import { LoaderCircle, Trash2 } from "lucide-react";
import { deletePost } from "@/app/posts/actions";
import { Button } from "@/components/ui/button";
import { initialCreatePostState } from "@/lib/posts/validation";

export function DeletePostButton({ postId }: { postId: string }) {
  const [state, action, pending] = useActionState(
    deletePost,
    initialCreatePostState,
  );

  return (
    <div className="post-delete-area">
      <div>
        <strong>게시글 삭제</strong>
        <p>삭제한 게시글과 연결된 정보는 복구할 수 없습니다.</p>
      </div>
      <form
        action={action}
        onSubmit={(event) => {
          if (!window.confirm("이 게시글을 삭제하시겠어요?")) {
            event.preventDefault();
          }
        }}
      >
        <input type="hidden" name="postId" value={postId} />
        <Button type="submit" variant="destructive" disabled={pending}>
          {pending ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Trash2 className="size-4" aria-hidden="true" />
          )}
          {pending ? "삭제하는 중" : "게시글 삭제"}
        </Button>
        {state.status === "error" ? (
          <p className="mt-2 text-xs text-destructive" role="alert">
            {state.message}
          </p>
        ) : null}
      </form>
    </div>
  );
}
