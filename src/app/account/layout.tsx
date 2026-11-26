import { SiteHeader } from "@/components/layout/site-header";

export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <>
      <SiteHeader />
      {children}
    </>
  );
}
