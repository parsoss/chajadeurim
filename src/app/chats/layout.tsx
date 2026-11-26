import { SiteHeader } from "@/components/layout/site-header";

export default function ChatsLayout({ children }: LayoutProps<"/chats">) {
  return (
    <>
      <SiteHeader />
      {children}
    </>
  );
}
