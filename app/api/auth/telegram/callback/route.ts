/**
 * Возврат из Telegram Login Widget. Подпись проверяет провайдер «telegram» в
 * auth.ts, сессию выдаёт сам Auth.js. Тот же адрес обслуживает и вход, и
 * привязку: при привязке есть сессия и подписанное намерение из настроек.
 */
import { isRedirectError } from "next/dist/client/components/redirect-error";
import { redirect } from "next/navigation";

import {
  auth,
  AuthError,
  linkTelegramAccount,
  readOAuthLinkIntent,
  setOAuthNotice,
  signIn,
} from "@/auth";
import { safeCallbackUrl } from "@/lib/safe-callback";

export async function GET(request: Request): Promise<Response> {
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const callbackUrl = safeCallbackUrl(params.callbackUrl);

  const session = await auth();
  if (session?.user?.id) {
    const intent = await readOAuthLinkIntent();
    if (intent?.provider === "telegram" && intent.userId === session.user.id) {
      await linkTelegramAccount(session.user.id, params);
    } else {
      await setOAuthNotice("link_denied");
    }
    redirect("/settings#oauth");
  }

  try {
    await signIn("telegram", { payload: JSON.stringify(params), redirectTo: callbackUrl });
  } catch (error) {
    if (isRedirectError(error)) throw error;
    if (error instanceof AuthError) redirect("/signin?error=TelegramSignin");
    throw error;
  }
  redirect(callbackUrl);
}
