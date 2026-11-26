import Image from "next/image";
import Link from "next/link";
import { CalendarDays, ImageIcon, MapPin, UserRound } from "lucide-react";
import { getLocalPostImagePath } from "@/lib/posts/images";
import type { PostItem } from "@/lib/posts/types";

const shortDate = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  month: "numeric",
  day: "numeric",
});

export function PostCard({ post }: { post: PostItem }) {
  const thumbnail = getLocalPostImagePath(post.images[0]?.storagePath);

  return (
    <Link href={`/posts/${post.id}`} className="post-list-item">
      <span
        className={`post-list-thumbnail${thumbnail ? "" : " is-empty"}`}
        aria-hidden="true"
      >
        {thumbnail ? (
          <Image
            src={thumbnail}
            alt=""
            fill
            sizes="70px"
            className="object-cover"
          />
        ) : (
          <ImageIcon aria-hidden="true" />
        )}
      </span>

      <span className="post-list-content">
        <strong>{post.title}</strong>
        <span className="post-list-meta">
          <span title="작성자 ID">
            <UserRound aria-hidden="true" />
            @{post.author.nickname}
          </span>
          <span title="장소">
            <MapPin aria-hidden="true" />
            {post.locationName}
          </span>
          <span title="날짜">
            <CalendarDays aria-hidden="true" />
            {post.happenedAt
              ? shortDate.format(new Date(post.happenedAt))
              : "시각 모름"}
          </span>
        </span>
      </span>
    </Link>
  );
}
