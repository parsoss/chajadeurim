-- Authentication hashes are base64url values (43 characters). Fixed-width
-- CHAR columns pad them with spaces and break constant-time fingerprint checks.
ALTER TABLE "sessions"
  ALTER COLUMN "id" TYPE VARCHAR(64);

ALTER TABLE "email_tokens"
  ALTER COLUMN "id" TYPE VARCHAR(64),
  ALTER COLUMN "fingerprint" TYPE VARCHAR(64);
