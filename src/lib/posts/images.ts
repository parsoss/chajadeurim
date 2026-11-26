export function getLocalPostImagePath(
  storagePath: string | undefined,
): string | null {
  if (
    !storagePath ||
    storagePath.startsWith("//") ||
    storagePath.includes("://")
  ) {
    return null;
  }

  return storagePath.startsWith("/") ? storagePath : `/${storagePath}`;
}
