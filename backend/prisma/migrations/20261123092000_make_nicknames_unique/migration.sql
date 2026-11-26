-- 닉네임 중복을 데이터베이스에서도 방지합니다.
CREATE UNIQUE INDEX "users_nickname_key" ON "users"("nickname");
