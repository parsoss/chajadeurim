import { SiteHeader } from "@/components/layout/site-header";

export default function PostsLayout({ children }: LayoutProps<"/posts">) {
  return (
    <>
      <SiteHeader />
      {children}
    </>
  );
}
