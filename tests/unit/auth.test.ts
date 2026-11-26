import assert from "node:assert/strict";
import { test } from "node:test";
import {
  emailSchema,
  signupSchema,
  passwordSchema,
} from "../../src/lib/auth/validation";
import { safeNextPath } from "../../src/lib/auth/redirect";
import { getApiUrl, isAllowedApiUrl } from "../../src/lib/api/config";

test("학교 이메일을 정규화하고 정확한 KAIST 도메인만 허용한다", () => {
  assert.equal(
    emailSchema.parse("  Student@KAIST.AC.KR  "),
    "student@kaist.ac.kr",
  );
  for (const email of [
    "student@gmail.com",
    "student@kaist.ac.kr.evil.test",
    "student@evilkaist.ac.kr",
    "student@sub.kaist.ac.kr",
    "@kaist.ac.kr",
    "student@kaist.ac.kr\n.evil.test",
  ]) {
    assert.equal(emailSchema.safeParse(email).success, false, email);
  }
});

test("가입 시 비밀번호 강도, UTF-8 길이, 확인 값을 검사한다", () => {
  assert.equal(passwordSchema.safeParse("longpassword123").success, true);
  for (const password of [
    "short1",
    "abcdefghijkl",
    "123456789012",
    "a1" + "가".repeat(25),
  ]) {
    assert.equal(passwordSchema.safeParse(password).success, false);
  }
  const values = {
    email: "student@kaist.ac.kr",
    nickname: "학우123",
    password: "longpassword123",
    confirmPassword: "longpassword123",
  };
  assert.equal(signupSchema.safeParse(values).success, true);
  assert.equal(
    signupSchema.safeParse({ ...values, confirmPassword: "different1234" })
      .success,
    false,
  );
  assert.equal(
    signupSchema.safeParse({ ...values, nickname: "<script>" }).success,
    false,
  );
});

test("외부·프로토콜 상대 URL·auth 재진입은 인증 후 이동 경로가 될 수 없다", () => {
  assert.equal(safeNextPath("/"), "/");
  assert.equal(safeNextPath("/posts"), "/posts");
  assert.equal(safeNextPath("/posts/new"), "/posts/new");
  assert.equal(
    safeNextPath("/posts/new?kind=found"),
    "/posts/new?kind=found",
  );
  assert.equal(safeNextPath("/account"), "/account");
  for (const input of [
    undefined,
    "https://evil.test",
    "//evil.test",
    "/\\evil.test",
    "/auth/callback",
    "/%2f%2fevil.test",
    ["/"],
  ]) {
    assert.equal(safeNextPath(input), "/posts");
  }
});

test("API 주소는 /api 경로의 HTTPS 또는 loopback 개발 주소만 허용한다", () => {
  for (const url of [
    "http://localhost:4000/api",
    "http://127.0.0.1:4000/api/",
    "https://api.example.com/api",
  ])
    assert.equal(isAllowedApiUrl(url), true);
  for (const url of [
    "http://example.com/api",
    "javascript:alert(1)",
    "https://user:pass@example.com/api",
    "https://example.com/other",
    "https://example.com/api?next=evil",
    "invalid",
  ])
    assert.equal(isAllowedApiUrl(url), false);
});

test("API 주소 설정을 검증하고 끝의 슬래시를 정규화한다", (t) => {
  const names = ["API_URL"] as const;
  const original = names.map((name) => [name, process.env[name]] as const);
  t.after(() =>
    original.forEach(([name, value]) =>
      value === undefined
        ? delete process.env[name]
        : (process.env[name] = value),
    ),
  );
  names.forEach((name) => delete process.env[name]);
  assert.equal(getApiUrl(), null);
  process.env.API_URL = "https://user:pass@example.com/api";
  assert.equal(getApiUrl(), null);
  process.env.API_URL = "http://127.0.0.1:4000/api/";
  assert.equal(getApiUrl(), "http://127.0.0.1:4000/api");
});
