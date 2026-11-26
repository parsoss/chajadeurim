import Image from "next/image";
import { cn } from "@/lib/utils";

export function BelongingsArtwork({
  className,
  preload = false,
  sizes = "(max-width: 767px) 95vw, 620px",
}: {
  className?: string;
  preload?: boolean;
  sizes?: string;
}) {
  return (
    <div className={cn("belongings-artwork", className)} aria-hidden="true">
      <Image
        src="/images/belongings-unboxed.webp"
        alt=""
        fill
        sizes={sizes}
        preload={preload}
        className="object-contain"
      />
    </div>
  );
}
