import { apiRequest } from "@/lib/api/server";

export async function GET(
  _request: Request,
  context: RouteContext<"/uploads/[filename]">,
) {
  const { filename } = await context.params;
  if (!/^[0-9a-f-]{36}\.(?:jpg|png|webp)$/.test(filename)) {
    return new Response(null, { status: 404 });
  }

  const response = await apiRequest(`/uploads/${encodeURIComponent(filename)}`);
  if (!response.ok) return new Response(null, { status: response.status });
  return new Response(response.body, {
    headers: {
      "Content-Type": response.headers.get("content-type") ?? "image/jpeg",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
