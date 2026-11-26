import { getCurrentUser } from "@/lib/auth/session";
import { getUnreadChatCount } from "@/lib/chats/server";

export async function GET() {
  if (!(await getCurrentUser())) {
    return Response.json({ count: 0 }, { status: 401 });
  }
  try {
    return Response.json({ count: await getUnreadChatCount() });
  } catch {
    return Response.json(
      { message: "읽지 않은 채팅 수를 불러오지 못했습니다." },
      { status: 503 },
    );
  }
}
