import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, LogIn } from "lucide-react";
import { BelongingsArtwork } from "@/components/home/belongings-artwork";
import { buttonVariants } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/session";
import { cn } from "@/lib/utils";

export default async function Home() {
  const user = await getCurrentUser();
  if (user) redirect("/posts");

  return (
    <section className="home-landing" aria-labelledby="home-title">
      <div className="landing-inner container-shell">
        <div className="landing-copy enter">
          <p className="landing-label">KAIST 분실물 및 습득물 서비스</p>
          <h1 id="home-title" className="landing-title">
            잃어버린 물건,
            <br />
            <span>찾아드림.</span>
          </h1>
          <div className="landing-actions">
            <Link
              href="/login"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "landing-button landing-button-outline",
              )}
            >
              <LogIn className="size-4" aria-hidden="true" />
              로그인
            </Link>
            <Link
              href="/signup"
              className={cn(
                buttonVariants({ variant: "ghost", size: "lg" }),
                "landing-button",
              )}
            >
              회원가입
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
        <BelongingsArtwork
          preload
          className="landing-art enter enter-delayed"
          sizes="(max-width: 767px) 100vw, (max-width: 1100px) 55vw, 650px"
        />
      </div>
    </section>
  );
}
