export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container-shell flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-[11px] leading-5 text-muted-foreground">
        <p className="flex flex-wrap gap-x-3 gap-y-1">
          <span>찾아드림</span>
          <span>KAIST 비공식 분실물 서비스</span>
        </p>
        <p>© {new Date().getFullYear()} 찾아드림</p>
      </div>
    </footer>
  );
}
