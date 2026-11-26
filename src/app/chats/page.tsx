import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { getChatRooms } from "@/lib/chats/server";

export const metadata: Metadata = { title: "채팅" };

export default async function ChatsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/chats");
  const rooms = await getChatRooms();

  return (
    <div className="chat-page">
      <div className="container-shell chat-shell">
        {rooms.length ? (
          <div className="chat-room-list">
            {rooms.map((room) => {
              const partner = room.owner.id === user.id ? room.requester : room.owner;
              return (
                <Link href={`/chats/${room.id}`} key={room.id}>
                  <span className="chat-room-icon"><MessageCircle aria-hidden="true" /></span>
                  <span>
                    <strong>
                      {room.post.title}
                      {room.unreadCount > 0 ? (
                        <b className="chat-room-unread">
                          {room.unreadCount > 99 ? "99+" : room.unreadCount}
                        </b>
                      ) : null}
                    </strong>
                    <small>{partner.nickname}</small>
                    <p>{room.messages[0]?.body ?? "채팅을 시작해 보세요."}</p>
                  </span>
                </Link>
              );
            })}
          </div>
        ) : (
          <p className="chat-empty">아직 채팅이 없어요.</p>
        )}
      </div>
    </div>
  );
}
