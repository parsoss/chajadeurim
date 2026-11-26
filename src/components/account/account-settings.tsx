"use client";

import { useActionState, useState } from "react";
import {
  LoaderCircle,
  Save,
  SearchCheck,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import {
  changePassword,
  checkNicknameAvailability,
  deleteAccount,
  updateProfile,
} from "@/app/account/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { initialAuthState } from "@/lib/auth/validation";

function Feedback({
  state,
}: {
  state: typeof initialAuthState;
}) {
  return state.message ? (
    <p
      role={state.status === "error" ? "alert" : "status"}
      className={state.status === "error" ? "account-form-error" : "account-form-success"}
    >
      {state.message}
    </p>
  ) : null;
}

export function AccountSettings({ nickname }: { nickname: string }) {
  const [nicknameValue, setNicknameValue] = useState(nickname);
  const [profileState, profileAction, profilePending] = useActionState(
    updateProfile,
    initialAuthState,
  );
  const [passwordState, passwordAction, passwordPending] = useActionState(
    changePassword,
    initialAuthState,
  );
  const [deleteState, deleteAction, deletePending] = useActionState(
    deleteAccount,
    initialAuthState,
  );
  const [availabilityState, availabilityAction, availabilityPending] =
    useActionState(checkNicknameAvailability, { status: "idle" });
  const hasCurrentAvailability =
    availabilityState.nickname === nicknameValue.trim();

  return (
    <section className="account-settings" aria-labelledby="account-settings-title">
      <h2 id="account-settings-title">계정 관리</h2>
      <form action={profileAction} className="account-setting-card">
        <div>
          <h3>닉네임 변경</h3>
          <p>게시글과 채팅에 표시되는 이름입니다.</p>
        </div>
        <Label htmlFor="account-nickname">닉네임</Label>
        <div className="account-nickname-field">
          <Input
            id="account-nickname"
            name="nickname"
            value={nicknameValue}
            onChange={(event) => setNicknameValue(event.target.value)}
            minLength={2}
            maxLength={20}
            required
            aria-invalid={Boolean(profileState.errors?.nickname)}
          />
          <Button
            type="submit"
            size="sm"
            variant="outline"
            formAction={availabilityAction}
            disabled={availabilityPending}
          >
            {availabilityPending ? (
              <LoaderCircle className="animate-spin" aria-hidden="true" />
            ) : (
              <SearchCheck aria-hidden="true" />
            )}
            중복 확인
          </Button>
        </div>
        {profileState.errors?.nickname ? <p className="account-form-error">{profileState.errors.nickname[0]}</p> : null}
        {hasCurrentAvailability && availabilityState.message ? (
          <p
            role={availabilityState.status === "error" ? "alert" : "status"}
            className={
              availabilityState.status === "error"
                ? "account-form-error"
                : "account-form-success"
            }
          >
            {availabilityState.message}
          </p>
        ) : null}
        <Feedback state={profileState} />
        <Button type="submit" size="sm" disabled={profilePending}>
          {profilePending ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <Save aria-hidden="true" />}
          저장
        </Button>
      </form>

      <form action={passwordAction} className="account-setting-card">
        <div>
          <h3>비밀번호 변경</h3>
          <p>변경 후 모든 기기에서 로그아웃됩니다.</p>
        </div>
        <Label htmlFor="current-password">현재 비밀번호</Label>
        <Input id="current-password" name="currentPassword" type="password" autoComplete="current-password" required />
        <Label htmlFor="new-password">새 비밀번호</Label>
        <Input id="new-password" name="newPassword" type="password" autoComplete="new-password" minLength={12} maxLength={72} required />
        <Label htmlFor="confirm-password">새 비밀번호 확인</Label>
        <Input id="confirm-password" name="confirmPassword" type="password" autoComplete="new-password" maxLength={72} required />
        <Feedback state={passwordState} />
        <Button type="submit" size="sm" disabled={passwordPending}>
          {passwordPending ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <ShieldCheck aria-hidden="true" />}
          비밀번호 변경
        </Button>
      </form>

      <form action={deleteAction} className="account-setting-card account-danger-card">
        <div>
          <h3>계정 삭제</h3>
          <p>게시글, 이미지, 채팅과 계정 정보가 모두 삭제되며 복구할 수 없습니다.</p>
        </div>
        <Label htmlFor="delete-password">현재 비밀번호</Label>
        <Input id="delete-password" name="currentPassword" type="password" autoComplete="current-password" required />
        <Feedback state={deleteState} />
        <Button type="submit" size="sm" variant="destructive" disabled={deletePending}>
          {deletePending ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <Trash2 aria-hidden="true" />}
          계정 삭제
        </Button>
      </form>
    </section>
  );
}
