import "server-only";

import { apiRequest } from "@/lib/api/server";
import { getCurrentSession } from "@/lib/auth/session";
import type { ChatRoom, ChatRoomSummary } from "@/lib/chats/types";

async function authenticatedRequest(path: `/${string}`) {
  const session = await getCurrentSession();
  if (!session) throw new Error("로그인이 필요합니다.");
  return apiRequest(path, { headers: { Cookie: session.cookie } });
}

export async function getChatRooms(): Promise<ChatRoomSummary[]> {
  const response = await authenticatedRequest("/chats");
  if (!response.ok) throw new Error("채팅 목록을 불러오지 못했습니다.");
  const payload = (await response.json()) as { rooms?: ChatRoomSummary[] };
  if (!Array.isArray(payload.rooms))
    throw new Error("채팅 응답이 올바르지 않습니다.");
  return payload.rooms;
}

export async function getUnreadChatCount(): Promise<number> {
  const response = await authenticatedRequest("/chats/unread-count");
  if (!response.ok) throw new Error("읽지 않은 채팅 수를 불러오지 못했습니다.");
  const payload = (await response.json()) as { count?: unknown };
  if (
    typeof payload.count !== "number" ||
    !Number.isInteger(payload.count) ||
    payload.count < 0
  ) {
    throw new Error("읽지 않은 채팅 응답이 올바르지 않습니다.");
  }
  return payload.count;
}

export async function getChatRoom(id: string): Promise<ChatRoom | null> {
  const response = await authenticatedRequest(
    `/chats/${encodeURIComponent(id)}`,
  );
  if (response.status === 404 || response.status === 400) return null;
  if (!response.ok) throw new Error("채팅방을 불러오지 못했습니다.");
  const payload = (await response.json()) as { room?: ChatRoom };
  return payload.room ?? null;
}
