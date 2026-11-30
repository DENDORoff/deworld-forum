/**
 * Аватары на основе головы скина Minecraft через Mojang API.
 *
 * Поток:
 *  1. api.mojang.com/users/profiles/minecraft/{nick} → UUID
 *  2. Crafatar (обёртка над Mojang) → изображение головы (3D bust)
 *  3. При неудаче — рандомный скин (случайный UUID → тот же эндпоинт heads)
 *
 * Картинка загружается браузером напрямую; при ошибке UserAvatar показывает инициалы.
 * Нет API-ключей, нет загрузки изображений пользователем.
 */

export const SKIN_AVATAR_SIZE = 256;

const MINECRAFT_NICKNAME = /^[A-Za-z0-9_]{3,16}$/;

/** Ник Minecraft: 3–16 символов, латиница, цифры и «_». */
export function isValidMinecraftNickname(nickname: string): boolean {
  return MINECRAFT_NICKNAME.test(nickname);
}

/**
 * UUID игрока по никнейму через Mojang API.
 * Возвращает null, если ник не найден или API недоступен.
 */
export async function minecraftUuid(nickname: string): Promise<string | null> {
  const clean = nickname.trim();
  if (!isValidMinecraftNickname(clean)) return null;

  try {
    const res = await fetch(
      `https://api.mojang.com/users/profiles/minecraft/${encodeURIComponent(clean)}`,
      { signal: AbortSignal.timeout(5000), cache: "no-store" },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { id?: string; name?: string };
    return typeof data.id === "string" ? data.id : null;
  } catch {
    return null;
  }
}

/**
 * URL головы (3D bust) по UUID через Crafatar.
 * Crafatar использует Mojang API под капотом, не требует ключей.
 */
export function minecraftHeadUrl(uuid: string, size: number = SKIN_AVATAR_SIZE): string {
  const safeSize = Number.isInteger(size) && size > 0 && size <= 1024 ? size : SKIN_AVATAR_SIZE;
  // Убираем дефисы из UUID — Crafatar принимает обе формы, но без дефисов стабильнее.
  const cleanUuid = uuid.replace(/-/g, "");
  return `https://crafatar.com/avatars/${cleanUuid}?size=${safeSize}&overlay`;
}

/** URL рандомной головы скина (fallback, если ник не найден в Mojang). */
export function randomHeadUrl(size: number = SKIN_AVATAR_SIZE): string {
  const safeSize = Number.isInteger(size) && size > 0 && size <= 1024 ? size : SKIN_AVATAR_SIZE;
  const randomUuid = Array.from({ length: 32 }, () =>
    "0123456789abcdef"[Math.floor(Math.random() * 16)],
  ).join("");
  return `https://crafatar.com/avatars/${randomUuid}?size=${safeSize}&overlay`;
}

/**
 * URL аватара по никнейму: пробует Mojang API, при неудаче — рандомный скин.
 * Возвращает { url, isRandom }.
 */
export async function minecraftSkinAvatarUrl(
  nickname: string,
  size: number = SKIN_AVATAR_SIZE,
): Promise<{ url: string; isRandom: boolean }> {
  const uuid = await minecraftUuid(nickname);
  if (uuid) {
    return { url: minecraftHeadUrl(uuid, size), isRandom: false };
  }
  return { url: randomHeadUrl(size), isRandom: true };
}

/**
 * Проверка, что ссылка — сгенерированный нами аватар-голова (Crafatar).
 * Используется при отвязке/обновлении, чтобы не затирать аватар пользователя.
 */
export function isSkinAvatarUrl(url: string | null | undefined): boolean {
  if (!url) return false;

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }

  if (parsed.protocol !== "https:") return false;
  if (parsed.search || parsed.hash || parsed.port) return false;

  return (
    parsed.hostname === "crafatar.com" &&
    /^\/avatars\/[0-9a-f]{32}(\?size=\d+(&overlay)?)?$/.test(parsed.pathname)
  );
}
