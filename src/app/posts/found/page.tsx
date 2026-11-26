import type { Metadata } from "next";
import { PostArchivePage } from "@/components/posts/post-archive-page";

export const metadata: Metadata = {
  title: "찾았어요 게시판",
  description: "KAIST 캠퍼스에서 발견한 물건의 주인을 찾는 게시글입니다.",
};

export default async function FoundPostsPage({
  searchParams,
}: PageProps<"/posts/found">) {
  return <PostArchivePage kind="found" searchParams={searchParams} />;
}
