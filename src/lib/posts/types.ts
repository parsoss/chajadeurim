export type PostKind = "lost" | "found";
export type PostStatus = "open" | "resolved";
export type PostSort = "latest" | "recommended";

export type PostCategory = {
  id: string;
  name: string;
};

export type PostItem = {
  id: string;
  kind: PostKind;
  status: PostStatus;
  title: string;
  description: string;
  locationName: string;
  latitude: number | null;
  longitude: number | null;
  happenedAt: string | null;
  createdAt: string;
  updatedAt: string;
  recommendationCount: number;
  author: {
    id: string;
    nickname: string;
  };
  category: PostCategory;
  images: {
    id: string;
    storagePath: string;
    capturedAt: string | null;
    exifLatitude: number | null;
    exifLongitude: number | null;
  }[];
};

export type PostRecommendationState = {
  count: number;
  recommended: boolean;
};

export type PostPage = {
  posts: PostItem[];
  totalCount: number;
  page: number;
  pageCount: number;
};

export const POST_KIND_LABEL: Record<PostKind, string> = {
  lost: "찾아요",
  found: "찾았어요",
};

export function getPostStatusLabel(
  kind: PostKind,
  status: PostStatus,
): string {
  if (kind === "lost") {
    return status === "resolved" ? "이미 찾음" : "찾고 있음";
  }

  return status === "resolved" ? "전달 완료" : "주인 찾는 중";
}
