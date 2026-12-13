-- Base64url credential ID от аутентификатора (WebAuthn).
ALTER TABLE "WebauthnKey" ADD COLUMN "credentialId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "WebauthnKey_credentialId_key" ON "WebauthnKey"("credentialId");
