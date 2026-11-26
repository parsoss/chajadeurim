import "server-only";

import { getApiUrl } from "@/lib/api/config";

export async function apiRequest(
  path: `/${string}`,
  init: RequestInit = {},
): Promise<Response> {
  const apiUrl = getApiUrl();
  if (!apiUrl) throw new ApiConfigurationError();

  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  return fetch(`${apiUrl}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });
}

class ApiConfigurationError extends Error {
  constructor() {
    super("API_URL is not configured");
    this.name = "ApiConfigurationError";
  }
}
