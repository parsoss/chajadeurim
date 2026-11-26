import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PostForm } from "@/components/posts/post-form";
import { getCurrentUser } from "@/lib/auth/session";
import { getPostCategories } from "@/lib/posts/server";
import type { PostKind } from "@/lib/posts/types";

export const metadata: Metadata = {
  title: "게시글 등록",
  description: "분실물 또는 습득물 게시글을 등록합니다.",
};

export default async function NewPostPage({
  searchParams,
}: PageProps<"/posts/new">) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/posts/new");

  const query = await searchParams;
  const initialKind: PostKind = query.kind === "found" ? "found" : "lost";
  const categories = await getPostCategories();

  return (
    <div className="post-editor-page">
      <div className="container-shell post-editor-shell">
        <div className="post-editor-heading">
          <h1>새 게시글</h1>
        </div>
        <PostForm
          categories={categories}
          initialKind={initialKind}
          mapApiKey={process.env.NEXT_PUBLIC_KAKAO_MAP_APP_KEY}
        />
      </div>
    </div>
  );
}
