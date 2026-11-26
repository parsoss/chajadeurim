"use server";

import { redirect } from "next/navigation";
import { apiRequest } from "@/lib/api/server";

export async function confirmEmail(formData: FormData): Promise<void> {
  const token = formData.get("token");
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(token))
    redirect("/auth/error");

  let response: Response;
  try {
    response = await apiRequest("/auth/email/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });
  } catch {
    redirect("/auth/error");
  }

  if (!response.ok) redirect("/auth/error");
  redirect("/login?verified=1");
}
