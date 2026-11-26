import type { Metadata } from "next";
import { PostArchivePage } from "@/components/posts/post-archive-page";

export const metadata: Metadata = {
  title: "찾아요 게시판",
  description: "KAIST 캠퍼스에서 잃어버린 물건을 찾는 게시글입니다.",
};

export default async function LostPostsPage({
  searchParams,
}: PageProps<"/posts/lost">) {
  return <PostArchivePage kind="lost" searchParams={searchParams} />;
}
