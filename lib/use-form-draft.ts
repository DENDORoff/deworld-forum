"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

/**
 * Черновик формы в localStorage.
 *
 * Чтение идёт через useSyncExternalStore: на сервере и при гидратации
 * возвращается null, поэтому разметка не расходится, а после гидратации
 * черновик подхватывается сам. В другие вкладки изменения приходят по
 * событию storage, в текущую — по собственному событию.
 */

const DRAFT_EVENT = "dw:draft-change";

function subscribe(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(DRAFT_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(DRAFT_EVENT, onChange);
  };
}

function readDraft(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function useFormDraft<T extends Record<string, unknown>>(key: string) {
  const storageKey = `dw:draft:${key}`;

  const raw = useSyncExternalStore(
    subscribe,
    () => readDraft(storageKey),
    () => null,
  );

  const saved = useMemo<T | null>(() => {
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }, [raw]);

  const save = useCallback(
    (value: T) => {
      const isEmpty = Object.values(value).every(
        (item) => item === "" || item === false || item == null,
      );
      try {
        if (isEmpty) window.localStorage.removeItem(storageKey);
        else window.localStorage.setItem(storageKey, JSON.stringify(value));
      } catch {
        // Приватный режим или переполненное хранилище — просто без черновика.
      }
      window.dispatchEvent(new Event(DRAFT_EVENT));
    },
    [storageKey],
  );

  const clear = useCallback(() => {
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // Хранилище недоступно — чистить нечего.
    }
    window.dispatchEvent(new Event(DRAFT_EVENT));
  }, [storageKey]);

  return { saved, save, clear };
}
