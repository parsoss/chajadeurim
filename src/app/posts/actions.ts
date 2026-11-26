"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { apiRequest } from "@/lib/api/server";
import { getCurrentSession } from "@/lib/auth/session";
import {
  createPostFormSchema,
  localDateTimeToIso,
  postIdSchema,
  postStatusSchema,
  updatePostFormSchema,
  type CreatePostFormState,
} from "@/lib/posts/validation";

export type PostActionState = {
  status: "idle" | "success" | "error";
  message?: string;
};

const MAX_IMAGE_SIZE = 8 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function togglePostRecommendation(
  _previous: PostActionState,
  formData: FormData,
): Promise<PostActionState> {
  const postId = postIdSchema.safeParse(formData.get("postId"));
  if (!postId.success) {
    return { status: "error", message: "게시글 정보를 확인해 주세요." };
  }

  const session = await getCurrentSession();
  if (!session) {
    return {
      status: "error",
      message: "추천하려면 다시 로그인해 주세요.",
    };
  }

  try {
    const response = await apiRequest(
      `/posts/${encodeURIComponent(postId.data)}/recommendation`,
      { method: "POST", headers: { Cookie: session.cookie } },
    );
    if (!response.ok) {
      return {
        status: "error",
        message: "추천을 반영하지 못했습니다. 다시 시도해 주세요.",
      };
    }
  } catch {
    return {
      status: "error",
      message: "추천을 반영하지 못했습니다. 다시 시도해 주세요.",
    };
  }

  revalidatePath("/posts");
  revalidatePath(`/posts/${postId.data}`);
  return { status: "success" };
}

export async function createPost(
  _previous: CreatePostFormState,
  formData: FormData,
): Promise<CreatePostFormState> {
  const session = await getCurrentSession();
  if (!session)
    return {
      status: "error",
      message: "로그인이 만료되었습니다. 다시 로그인해 주세요.",
    };

  const parsed = createPostFormSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success)
    return {
      status: "error",
      message: "입력한 내용을 확인해 주세요.",
      errors: parsed.error.flatten().fieldErrors,
    };

  const { happenedAt, happenedAtUnknown, ...input } = parsed.data;
  let response: Response;
  try {
    response = await apiRequest("/posts", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: session.cookie,
      },
      body: JSON.stringify({
        ...input,
        happenedAt: happenedAtUnknown ? null : localDateTimeToIso(happenedAt),
      }),
    });
  } catch {
    return {
      status: "error",
      message: "게시글을 등록하지 못했습니다. 잠시 후 다시 시도해 주세요.",
    };
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as {
      code?: unknown;
    } | null;
    return {
      status: "error",
      message:
        body?.code === "INVALID_CATEGORY"
          ? "선택한 카테고리를 확인해 주세요."
          : response.status === 401 || response.status === 403
            ? "로그인을 다시 확인해 주세요."
            : "게시글을 등록하지 못했습니다. 잠시 후 다시 시도해 주세요.",
    };
  }

  const payload = (await response.json()) as { post?: { id?: unknown } };
  if (typeof payload.post?.id !== "string")
    return {
      status: "error",
      message: "게시글 등록 결과를 확인하지 못했습니다.",
    };

  const postId = payload.post.id;
  revalidatePath("/posts");
  revalidatePath("/account");
  return { status: "success", postId };
}

export async function updatePost(
  _previous: CreatePostFormState,
  formData: FormData,
): Promise<CreatePostFormState> {
  const session = await getCurrentSession();
  if (!session)
    return {
      status: "error",
      message: "로그인이 만료되었습니다. 다시 로그인해 주세요.",
    };

  const parsed = updatePostFormSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success)
    return {
      status: "error",
      message: "입력한 내용을 확인해 주세요.",
      errors: parsed.error.flatten().fieldErrors,
    };

  const { postId, happenedAt, happenedAtUnknown, ...input } = parsed.data;
  let response: Response;
  try {
    response = await apiRequest(`/posts/${encodeURIComponent(postId)}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: session.cookie,
      },
      body: JSON.stringify({
        ...input,
        happenedAt: happenedAtUnknown ? null : localDateTimeToIso(happenedAt),
      }),
    });
  } catch {
    return {
      status: "error",
      message: "게시글을 수정하지 못했습니다. 잠시 후 다시 시도해 주세요.",
    };
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as {
      code?: unknown;
    } | null;
    return {
      status: "error",
      message:
        body?.code === "INVALID_CATEGORY"
          ? "선택한 카테고리를 확인해 주세요."
          : response.status === 404
            ? "수정할 게시글을 찾을 수 없습니다."
            : response.status === 401 || response.status === 403
              ? "로그인을 다시 확인해 주세요."
              : "게시글을 수정하지 못했습니다. 잠시 후 다시 시도해 주세요.",
    };
  }

  revalidatePath("/posts");
  revalidatePath(`/posts/${postId}`);
  revalidatePath("/account");
  return { status: "success", postId };
}

export async function uploadPostImage(
  formData: FormData,
): Promise<PostActionState> {
  const postId = postIdSchema.safeParse(formData.get("postId"));
  const image = formData.get("image");
  if (
    !postId.success ||
    !(image instanceof File) ||
    image.size === 0
  )
    return { status: "error", message: "사진 정보를 확인해 주세요." };

  const imageError = validateImages([image], 0);
  if (imageError) return { status: "error", message: imageError };

  const session = await getCurrentSession();
  if (!session)
    return { status: "error", message: "로그인을 다시 확인해 주세요." };

  const response = await apiRequest(
    `/posts/${encodeURIComponent(postId.data)}/images`,
    {
      method: "POST",
      headers: { Cookie: session.cookie },
      body: formDataWithImage(image),
    },
  ).catch(() => null);
  if (!response?.ok)
    return {
      status: "error",
      message: "사진을 업로드하지 못했습니다. 다시 시도해 주세요.",
    };

  revalidatePath("/posts");
  revalidatePath(`/posts/${postId.data}`);
  revalidatePath("/account");
  return { status: "success" };
}

export async function discardNewPost(postId: string): Promise<void> {
  const parsed = postIdSchema.safeParse(postId);
  const session = await getCurrentSession();
  if (!parsed.success || !session) return;

  await apiRequest(`/posts/${encodeURIComponent(parsed.data)}`, {
    method: "DELETE",
    headers: { Cookie: session.cookie },
  }).catch(() => undefined);
  revalidatePath("/posts");
  revalidatePath("/account");
}

export async function updatePostStatus(
  _previous: PostActionState,
  formData: FormData,
): Promise<PostActionState> {
  const postId = postIdSchema.safeParse(formData.get("postId"));
  const status = postStatusSchema.safeParse(formData.get("status"));
  if (!postId.success || !status.success)
    return { status: "error", message: "게시글 정보를 확인해 주세요." };
  const session = await getCurrentSession();
  if (!session)
    return { status: "error", message: "로그인을 다시 확인해 주세요." };

  const response = await apiRequest(
    `/posts/${encodeURIComponent(postId.data)}/status`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: session.cookie,
      },
      body: JSON.stringify({ status: status.data }),
    },
  ).catch(() => null);
  if (!response?.ok)
    return { status: "error", message: "진행 상태를 변경하지 못했습니다." };

  revalidatePath("/posts");
  revalidatePath("/posts/lost");
  revalidatePath("/posts/found");
  revalidatePath(`/posts/${postId.data}`);
  revalidatePath("/account");
  return { status: "success" };
}

export async function deletePost(
  _previous: CreatePostFormState,
  formData: FormData,
): Promise<CreatePostFormState> {
  const parsed = postIdSchema.safeParse(formData.get("postId"));
  if (!parsed.success)
    return { status: "error", message: "게시글 정보를 확인해 주세요." };

  const session = await getCurrentSession();
  if (!session)
    return {
      status: "error",
      message: "로그인이 만료되었습니다. 다시 로그인해 주세요.",
    };

  let response: Response;
  try {
    response = await apiRequest(`/posts/${encodeURIComponent(parsed.data)}`, {
      method: "DELETE",
      headers: { Cookie: session.cookie },
    });
  } catch {
    return {
      status: "error",
      message: "게시글을 삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.",
    };
  }

  if (!response.ok)
    return {
      status: "error",
      message:
        response.status === 404
          ? "삭제할 게시글을 찾을 수 없습니다."
          : "게시글을 삭제하지 못했습니다. 다시 시도해 주세요.",
    };

  revalidatePath("/posts");
  revalidatePath("/account");
  redirect("/account");
}

export async function deletePostImage(
  _previous: CreatePostFormState,
  formData: FormData,
): Promise<CreatePostFormState> {
  const postId = postIdSchema.safeParse(formData.get("postId"));
  const imageId = postIdSchema.safeParse(formData.get("imageId"));
  if (!postId.success || !imageId.success)
    return { status: "error", message: "이미지 정보를 확인해 주세요." };

  const session = await getCurrentSession();
  if (!session)
    return { status: "error", message: "로그인을 다시 확인해 주세요." };

  const response = await apiRequest(
    `/posts/${encodeURIComponent(postId.data)}/images/${encodeURIComponent(imageId.data)}`,
    { method: "DELETE", headers: { Cookie: session.cookie } },
  ).catch(() => null);
  if (!response?.ok)
    return { status: "error", message: "이미지를 삭제하지 못했습니다." };

  revalidatePath(`/posts/${postId.data}`);
  revalidatePath(`/posts/${postId.data}/edit`);
  revalidatePath("/posts");
  return { status: "idle" };
}

function validateImages(images: File[], existingCount: number): string | null {
  if (images.length + existingCount > 5)
    return "이미지는 최대 5장까지 등록할 수 있습니다.";
  if (images.some((image) => image.size > MAX_IMAGE_SIZE))
    return "이미지 한 장의 크기는 8MB 이하여야 합니다.";
  if (images.some((image) => !ALLOWED_IMAGE_TYPES.has(image.type)))
    return "JPEG, PNG 또는 WebP 이미지만 등록할 수 있습니다.";
  return null;
}

function formDataWithImage(image: File): FormData {
  const body = new FormData();
  body.append("image", image);
  return body;
}
