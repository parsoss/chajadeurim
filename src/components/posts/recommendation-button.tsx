"use client";

import { useActionState } from "react";
import Link from "next/link";
import { ThumbsUp } from "lucide-react";
import {
  togglePostRecommendation,
  type PostActionState,
} from "@/app/posts/actions";

const initialState: PostActionState = { status: "idle" };

type RecommendationButtonProps = {
  postId: string;
  count: number;
  recommended: boolean;
  isSignedIn: boolean;
};

export function RecommendationButton({
  postId,
  count,
  recommended,
  isSignedIn,
}: RecommendationButtonProps) {
  const [state, action, isPending] = useActionState(
    togglePostRecommendation,
    initialState,
  );
  const className = `post-recommendation-button${
    recommended ? " is-recommended" : ""
  }`;

  if (!isSignedIn) {
    return (
      <Link
        href={`/login?next=${encodeURIComponent(`/posts/${postId}`)}`}
        className={className}
        aria-label={`로그인하고 추천하기, 현재 ${count}개`}
      >
        <ThumbsUp aria-hidden="true" />
        <span>추천</span>
        <strong>{count}</strong>
      </Link>
    );
  }

  return (
    <div className="post-recommendation-wrap">
      <form action={action}>
        <input type="hidden" name="postId" value={postId} />
        <button
          type="submit"
          className={className}
          aria-pressed={recommended}
          disabled={isPending}
        >
          <ThumbsUp aria-hidden="true" />
          <span>{recommended ? "추천 취소" : "추천"}</span>
          <strong>{count}</strong>
        </button>
      </form>
      {state.status === "error" ? (
        <p className="post-recommendation-error" role="alert">
          {state.message}
        </p>
      ) : null}
    </div>
  );
}
