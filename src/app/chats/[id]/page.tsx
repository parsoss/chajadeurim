import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ChatComposer } from "@/components/chats/chat-composer";
import { getCurrentUser } from "@/lib/auth/session";
import { getChatRoom } from "@/lib/chats/server";

export const metadata: Metadata = { title: "채팅방" };

const time = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export default async function ChatRoomPage({ params }: PageProps<"/chats/[id]">) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/chats/${id}`)}`);
  const room = await getChatRoom(id);
  if (!room) notFound();
  const partner = room.owner.id === user.id ? room.requester : room.owner;

  return (
    <div className="chat-page">
      <div className="container-shell chat-room-shell">
        <header className="chat-room-header">
          <Link href="/chats"><ArrowLeft aria-hidden="true" />채팅 목록</Link>
          <div><h1>{partner.nickname}</h1><Link href={`/posts/${room.post.id}`}>{room.post.title}</Link></div>
        </header>
        <div className="chat-messages" aria-live="polite">
          {room.messages.length ? (
            room.messages.map((message) => {
              const mine = message.sender.id === user.id;
              return (
                <div key={message.id} className={mine ? "is-mine" : ""}>
                  <span>{mine ? "나" : message.sender.nickname}</span>
                  <p>{message.body}</p>
                  <time dateTime={message.createdAt}>{time.format(new Date(message.createdAt))}</time>
                </div>
              );
            })
          ) : (
            <p className="chat-messages-empty">
              첫 메시지를 보내 대화를 시작해 보세요.
            </p>
          )}
        </div>
        <ChatComposer roomId={room.id} />
      </div>
    </div>
  );
}
