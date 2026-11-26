export function isAllowedApiUrl(value: string): boolean {
  try {
    const url = new URL(value);
    const pathname = url.pathname.replace(/\/+$/, "");
    return (
      !url.username &&
      !url.password &&
      pathname === "/api" &&
      !url.search &&
      !url.hash &&
      (url.protocol === "https:" ||
        (url.protocol === "http:" &&
          ["localhost", "127.0.0.1"].includes(url.hostname)))
    );
  } catch {
    return false;
  }
}

export function getApiUrl(): string | null {
  const value = process.env.API_URL?.trim();
  if (!value || !isAllowedApiUrl(value)) return null;
  return value.replace(/\/+$/, "");
}
