import type { Metadata } from "next";
import localFont from "next/font/local";
import { SiteFooter } from "@/components/layout/site-footer";
import "./globals.css";

const pretendard = localFont({
  src: "../../public/fonts/pretendard-variable.woff2",
  variable: "--font-pretendard",
  weight: "100 900",
  display: "swap",
});

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "찾아드림 | KAIST 분실물 서비스",
    template: "%s | 찾아드림",
  },
  description:
    "KAIST 분실물 및 습득물 통합 서비스 찾아드림. 학교 이메일로 가입하고 로그인하세요.",
  applicationName: "찾아드림",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${pretendard.variable} h-full scroll-smooth antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <a
          href="#main-content"
          className="sr-only fixed left-4 top-4 z-50 rounded-lg bg-primary px-4 py-3 text-white focus:not-sr-only"
        >
          본문으로 건너뛰기
        </a>
        <main id="main-content" className="flex-1" tabIndex={-1}>
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
