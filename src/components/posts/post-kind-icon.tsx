import { Check, Search } from "lucide-react";
import type { PostKind } from "@/lib/posts/types";

export function PostKindIcon({
  kind,
  className = "size-5",
}: {
  kind: PostKind;
  className?: string;
}) {
  const Icon = kind === "lost" ? Search : Check;

  return (
    <Icon
      className={className}
      strokeWidth={1.8}
      aria-hidden="true"
    />
  );
}
