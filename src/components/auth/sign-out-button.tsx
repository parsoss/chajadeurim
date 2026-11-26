"use client";

import { useActionState } from "react";
import { LogOut } from "lucide-react";
import { signOut } from "@/app/(auth)/actions";
import { initialAuthState } from "@/lib/auth/validation";
import { Button } from "@/components/ui/button";

export function SignOutButton() {
  const [state, action, pending] = useActionState(signOut, initialAuthState);
  return (
    <form action={action} className="space-y-3">
      <Button
        type="submit"
        variant="outline"
        disabled={pending}
        aria-busy={pending}
      >
        <LogOut className="size-4" aria-hidden="true" />
        {pending ? "로그아웃 중…" : "로그아웃"}
      </Button>
      {state.message && (
        <p role="alert" className="text-sm text-destructive">
          {state.message}
        </p>
      )}
    </form>
  );
}
