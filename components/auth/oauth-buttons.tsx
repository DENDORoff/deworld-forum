import type { ComponentType } from "react";

import { configuredOAuthProviders, type OAuthProviderId } from "@/auth";
import { oauthSignInAction } from "@/lib/actions/auth";
import {
  DiscordIcon,
  GitHubIcon,
  GoogleIcon,
  TelegramIcon,
  YandexIcon,
} from "@/components/auth/provider-icons";

const ICONS: Record<OAuthProviderId, ComponentType<{ size?: number }>> = {
  google: GoogleIcon,
  yandex: YandexIcon,
  github: GitHubIcon,
  discord: DiscordIcon,
  telegram: TelegramIcon,
};

/** Кнопки входа через внешние сервисы. Показываем только настроенные провайдеры. */
export function OAuthButtons({
  callbackUrl,
  label = "или войти через",
}: {
  callbackUrl: string;
  label?: string;
}) {
  const providers = configuredOAuthProviders();

  if (providers.length === 0) return null;

  return (
    <div>
      <div className="flex items-center gap-3 text-xs font-medium uppercase tracking-wider text-stone-400">
        <span className="h-px flex-1 bg-stone-200" aria-hidden />
        {label}
        <span className="h-px flex-1 bg-stone-200" aria-hidden />
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-2">
        {providers.map((provider) => {
          const Icon = ICONS[provider.id];
          return (
            <li key={provider.id}>
              <form action={oauthSignInAction.bind(null, provider.id, callbackUrl)}>
                <button
                  type="submit"
                  className="btn-secondary focus-ring h-12 w-full px-4 text-sm"
                >
                  <Icon size={18} />
                  {provider.label}
                </button>
              </form>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
