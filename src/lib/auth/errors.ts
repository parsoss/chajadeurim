export async function authErrorMessage(response: Response): Promise<string> {
  const body = await response
    .json()
    .catch(() => null) as { code?: unknown } | null;
  const code = typeof body?.code === "string" ? body.code : undefined;

  switch (code) {
    case "INVALID_CREDENTIALS":
      return "이메일 또는 비밀번호를 확인해 주세요.";
    case "EMAIL_NOT_VERIFIED":
      return "학교 이메일의 인증 링크를 먼저 눌러 주세요. 메일이 없으면 인증 메일을 다시 받을 수 있어요.";
    case "INVALID_PASSWORD_RESET_LINK":
      return "비밀번호 재설정 링크가 만료되었거나 이미 사용되었습니다.";
    case "INVALID_CURRENT_PASSWORD":
      return "현재 비밀번호를 확인해 주세요.";
    case "NICKNAME_TAKEN":
      return "이미 사용 중인 닉네임입니다.";
  }

  if (response.status === 429)
    return "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.";
  if (response.status === 401)
    return "이메일 또는 비밀번호를 확인해 주세요.";
  if (response.status === 403)
    return "학교 이메일 인증을 먼저 완료해 주세요.";
  return "인증 요청을 완료하지 못했습니다. 잠시 후 다시 시도해 주세요.";
}
