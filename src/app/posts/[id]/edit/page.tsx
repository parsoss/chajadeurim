import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { DeletePostButton } from "@/components/posts/delete-post-button";
import { PostImageManager } from "@/components/posts/post-image-manager";
import { PostForm } from "@/components/posts/post-form";
import { getCurrentUser } from "@/lib/auth/session";
import { getPost, getPostCategories } from "@/lib/posts/server";

export const metadata: Metadata = { title: "게시글 수정" };

export default async function EditPostPage({
  params,
}: PageProps<"/posts/[id]/edit">) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/posts/${id}/edit`)}`);

  const [post, categories] = await Promise.all([
    getPost(id),
    getPostCategories(),
  ]);
  if (!post || post.author.id !== user.id) notFound();

  return (
    <div className="post-editor-page">
      <div className="container-shell post-editor-shell">
        <div className="post-editor-heading">
          <p className="posts-eyebrow">게시글 관리</p>
          <h1>게시글 수정</h1>
          <p>물건 정보와 진행 상태를 최신 내용으로 관리해 주세요.</p>
        </div>
        <PostImageManager post={post} />
        <PostForm
          categories={categories}
          post={post}
          mapApiKey={process.env.NEXT_PUBLIC_KAKAO_MAP_APP_KEY}
        />
        <DeletePostButton postId={post.id} />
      </div>
    </div>
  );
}
