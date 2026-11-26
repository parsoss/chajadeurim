import { expect, test } from "@playwright/test";

test("홈 탐색과 실제 회원가입 화면 이동", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page).toHaveTitle(/찾아드림/);
  await expect(page.locator("html")).toHaveAttribute("lang", "ko");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "잃어버린 물건",
  );
  await expect
    .poll(() =>
      page.locator("main img").evaluate((node) => {
        const image = node as HTMLImageElement;
        return image.complete && image.naturalWidth > 0;
      }),
    )
    .toBe(true);
  await page
    .getByRole("main")
    .getByRole("link", { name: "로그인", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "로그인", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("main")
    .getByRole("link", { name: "회원가입", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "회원가입", exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("키 미설정 상태를 안내하고 인증 성공을 가장하지 않는다", async ({
  page,
}) => {
  await page.goto("/signup");
  await expect(
    page.getByRole("alert").filter({ hasText: "인증 서비스 준비 중" }),
  ).toContainText("연결 설정이 필요합니다");
  await expect(
    page.getByRole("button", { name: "인증 서비스 준비 중" }),
  ).toBeDisabled();
  await expect(page.getByLabel("KAIST 이메일")).toBeDisabled();
});

test("브라우저 제약을 우회해도 Server Action이 외부 도메인을 거부한다", async ({
  page,
}) => {
  await page.goto("/login");
  await page
    .locator("fieldset")
    .evaluate((node) => node.removeAttribute("disabled"));
  await page
    .getByRole("button", { name: "인증 서비스 준비 중" })
    .evaluate((node) => node.removeAttribute("disabled"));
  await page.getByLabel("KAIST 이메일").fill("attacker@gmail.com");
  await page.getByLabel("비밀번호", { exact: true }).fill("password12345");
  await page.getByRole("button", { name: "인증 서비스 준비 중" }).click();
  await expect(
    page.getByText("@kaist.ac.kr 학교 이메일을 입력해 주세요."),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

test("미인증 접근과 잘못된 인증 링크는 안전한 경로로 이동한다", async ({
  page,
}) => {
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login\?next=\/account$/);
  await page.goto("/auth/confirm?type=recovery&next=https://evil.test");
  await expect(page).toHaveURL(/\/auth\/error$/);
  await expect(
    page.getByRole("heading", { name: "인증 링크를 확인해 주세요" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "인증 메일 다시 받기" }).click();
  await expect(page).toHaveURL(/\/resend-confirmation$/);
});

test("홈과 인증 화면은 좁은 뷰포트에서도 가로로 넘치지 않는다", async ({
  page,
}) => {
  for (const path of [
    "/",
    "/login",
    "/signup",
    "/resend-confirmation",
    "/forgot-password",
    "/reset-password",
    "/auth/error",
  ]) {
    await page.goto(path);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await expect(page.locator("main h1")).toBeVisible();
  }
});
