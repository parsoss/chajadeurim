"use client";

import { useActionState } from "react";
import { Info, LoaderCircle } from "lucide-react";
import { resetPassword } from "@/app/(auth)/actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { initialAuthState } from "@/lib/auth/validation";

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(
    resetPassword,
    initialAuthState,
  );
  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="token" value={token} />
      {state.message ? (
        <Alert variant="destructive" className="rounded-xl border-0 bg-red-50 p-4">
          <Info aria-hidden="true" />
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      ) : null}
      <fieldset disabled={pending} className="space-y-[18px]">
        <legend className="sr-only">새 비밀번호 설정</legend>
        <label className="block space-y-2">
          <Label asChild><span>새 비밀번호</span></Label>
          <Input
            name="password"
            type="password"
            required
            minLength={12}
            maxLength={72}
            autoComplete="new-password"
            className="auth-input"
            aria-invalid={Boolean(state.errors?.password)}
          />
          {state.errors?.password ? (
            <span className="block text-xs text-destructive">{state.errors.password[0]}</span>
          ) : (
            <span className="block text-[11px] text-muted-foreground">영문과 숫자를 포함해 12자 이상 입력해 주세요.</span>
          )}
        </label>
        <label className="block space-y-2">
          <Label asChild><span>새 비밀번호 확인</span></Label>
          <Input
            name="confirmPassword"
            type="password"
            required
            maxLength={72}
            autoComplete="new-password"
            className="auth-input"
            aria-invalid={Boolean(state.errors?.confirmPassword)}
          />
          {state.errors?.confirmPassword ? (
            <span className="block text-xs text-destructive">{state.errors.confirmPassword[0]}</span>
          ) : null}
        </label>
        <Button type="submit" className="auth-submit" disabled={pending}>
          {pending ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
          {pending ? "변경 중…" : "비밀번호 변경"}
        </Button>
      </fieldset>
    </form>
  );
}
