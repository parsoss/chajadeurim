import Link from "next/link";
import { cn } from "@/lib/utils";

function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="13" fill="currentColor" />
      <path
        d="M13.5 14.5h10a7.5 7.5 0 0 1 0 15H19"
        stroke="white"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="m16.5 9-6 5.5 6 5.5"
        stroke="white"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label="찾아드림 홈"
      className={cn(
        "brand-logo inline-flex shrink-0 items-center gap-2.5 rounded-md",
        className,
      )}
    >
      <BrandMark className="size-9 text-primary" />
      <span className="text-[23px] font-extrabold tracking-[-0.06em]">
        찾아드림
      </span>
    </Link>
  );
}
