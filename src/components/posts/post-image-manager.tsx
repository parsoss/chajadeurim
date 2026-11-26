"use client";

import Image from "next/image";
import { useActionState } from "react";
import { LoaderCircle, Trash2 } from "lucide-react";
import { deletePostImage } from "@/app/posts/actions";
import { Button } from "@/components/ui/button";
import { getLocalPostImagePath } from "@/lib/posts/images";
import type { PostItem } from "@/lib/posts/types";
import { initialCreatePostState } from "@/lib/posts/validation";

function ImageDeleteForm({
  postId,
  image,
}: {
  postId: string;
  image: PostItem["images"][number];
}) {
  const [state, action, pending] = useActionState(
    deletePostImage,
    initialCreatePostState,
  );
  const source = getLocalPostImagePath(image.storagePath);
  if (!source) return null;

  return (
    <div className="post-image-manage-item">
      <Image src={source} alt="등록된 게시글 사진" fill sizes="160px" />
      <form action={action}>
        <input type="hidden" name="postId" value={postId} />
        <input type="hidden" name="imageId" value={image.id} />
        <Button
          type="submit"
          variant="destructive"
          size="icon-sm"
          disabled={pending}
          aria-label="사진 삭제"
        >
          {pending ? (
            <LoaderCircle className="animate-spin" aria-hidden="true" />
          ) : (
            <Trash2 aria-hidden="true" />
          )}
        </Button>
      </form>
      {state.status === "error" ? (
        <p role="alert">{state.message}</p>
      ) : null}
    </div>
  );
}

export function PostImageManager({ post }: { post: PostItem }) {
  if (!post.images.length) return null;
  return (
    <section className="post-image-manager" aria-labelledby="image-manager-title">
      <div>
        <h2 id="image-manager-title">등록된 사진</h2>
        <p>사진별 삭제 버튼으로 필요 없는 사진을 정리할 수 있습니다.</p>
      </div>
      <div className="post-image-manage-grid">
        {post.images.map((image) => (
          <ImageDeleteForm key={image.id} postId={post.id} image={image} />
        ))}
      </div>
    </section>
  );
}
