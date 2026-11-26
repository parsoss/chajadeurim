const allowedNextPaths = [
  "/",
  "/posts",
  "/posts/new",
  "/posts/new?kind=lost",
  "/posts/new?kind=found",
  "/account",
] as const;

export type AuthNextPath = (typeof allowedNextPaths)[number];

const allowedNextPathSet = new Set<string>(allowedNextPaths);

export function safeNextPath(value: unknown): AuthNextPath {
  return typeof value === "string" && allowedNextPathSet.has(value)
    ? (value as AuthNextPath)
    : "/posts";
}
