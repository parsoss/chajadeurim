import Link from "next/link";
import {
  CircleUserRound,
  SquarePen,
} from "lucide-react";
import { HeaderSignOutButton } from "@/components/auth/header-sign-out-button";
import { ChatNotificationLink } from "@/components/chats/chat-notification-link";
import { Logo } from "@/components/layout/logo";
import { getCurrentUser } from "@/lib/auth/session";
import { getUnreadChatCount } from "@/lib/chats/server";

export async function SiteHeader() {
  const user = await getCurrentUser();
  const unreadCount = user
    ? await getUnreadChatCount().catch(() => 0)
    : 0;
  return (
    <header className="site-header">
      <div className="container-shell flex h-[68px] items-center justify-between gap-4">
        <Logo />
        <nav aria-label="주요 메뉴" className="flex items-center gap-1">
          {user ? (
            <>
              <ChatNotificationLink initialCount={unreadCount} />
              <Link
                href="/posts/new"
                className="header-action-button"
                aria-label="글 쓰기"
                title="글 쓰기"
              >
                <SquarePen aria-hidden="true" />
              </Link>
              <div className="header-account-menu">
                <Link
                  href="/account"
                  aria-label={`${user.nickname} 계정`}
                  className="header-action-button header-account-link"
                  title="계정"
                >
                  <CircleUserRound aria-hidden="true" />
                  <span className="header-account-id">{user.nickname}</span>
                </Link>
                <div
                  className="header-account-dropdown"
                  aria-label="계정 메뉴"
                >
                  <Link href="/account" className="header-account-menu-item">
                    마이페이지
                  </Link>
                  <HeaderSignOutButton />
                </div>
              </div>
            </>
          ) : (
            <>
              <Link href="/login" className="header-login">
                로그인
              </Link>
              <Link
                href="/signup"
                className="header-signup"
              >
                회원가입
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
