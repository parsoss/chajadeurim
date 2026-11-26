"use client";

import { useActionState } from "react";
import { signOut } from "@/app/(auth)/actions";
import { initialAuthState } from "@/lib/auth/validation";

export function HeaderSignOutButton() {
  const [state, action, pending] = useActionState(signOut, initialAuthState);

  return (
    <form action={action}>
      <button
        type="submit"
        className="header-account-menu-item"
        disabled={pending}
        aria-busy={pending}
      >
        {pending ? "로그아웃 중…" : "로그아웃"}
      </button>
      {state.message ? (
        <p className="header-account-menu-error" role="alert">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
