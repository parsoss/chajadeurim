import { Logo } from "@/components/layout/logo";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="auth-shell">
      <aside className="auth-story" aria-label="찾아드림 소개">
        <div className="auth-brand">
          <Logo />
          <p>KAIST 분실물 및 습득물 서비스</p>
        </div>
      </aside>
      <div className="auth-main">
        <div className="auth-content enter">{children}</div>
      </div>
    </div>
  );
}
