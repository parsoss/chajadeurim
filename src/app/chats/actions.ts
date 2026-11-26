"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { apiRequest } from "@/lib/api/server";
import { getCurrentSession } from "@/lib/auth/session";

export type ChatActionState = { status: "idle" | "error"; message?: string };
const idSchema = z.uuid();

export async function openChat(
  _previous: ChatActionState,
  formData: FormData,
): Promise<ChatActionState> {
  const postId = idSchema.safeParse(formData.get("postId"));
  if (!postId.success)
    return { status: "error", message: "게시글을 확인해 주세요." };
  const session = await getCurrentSession();
  if (!session) return { status: "error", message: "로그인이 필요합니다." };

  const response = await apiRequest("/chats", {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: session.cookie },
    body: JSON.stringify({ postId: postId.data }),
  }).catch(() => null);
  if (!response?.ok)
    return { status: "error", message: "채팅을 시작하지 못했습니다." };
  const payload = (await response.json()) as { room?: { id?: unknown } };
  if (typeof payload.room?.id !== "string")
    return { status: "error", message: "채팅방을 확인하지 못했습니다." };
  redirect(`/chats/${payload.room.id}`);
}

export async function sendMessage(
  _previous: ChatActionState,
  formData: FormData,
): Promise<ChatActionState> {
  const roomId = idSchema.safeParse(formData.get("roomId"));
  const body = z
    .string()
    .trim()
    .min(1)
    .max(2000)
    .safeParse(formData.get("body"));
  if (!roomId.success || !body.success)
    return { status: "error", message: "메시지를 입력해 주세요." };
  const session = await getCurrentSession();
  if (!session) return { status: "error", message: "로그인이 필요합니다." };

  const response = await apiRequest(`/chats/${roomId.data}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: session.cookie },
    body: JSON.stringify({ body: body.data }),
  }).catch(() => null);
  if (!response?.ok)
    return { status: "error", message: "메시지를 보내지 못했습니다." };
  revalidatePath(`/chats/${roomId.data}`);
  revalidatePath("/chats");
  return { status: "idle" };
}
