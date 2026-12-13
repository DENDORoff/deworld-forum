/**
 * Оформление сайта: единственная тема — тёмная.
 * Светлая тема и «системная» палитра убраны, поэтому пользовательского
 * переключателя нет, а скрипт лишь фиксирует атрибут для CSS до отрисовки.
 */

export const THEME_STORAGE_KEY = "dw-theme";

export const THEME_CHOICES = ["dark"] as const;
export type ThemeChoice = (typeof THEME_CHOICES)[number];

export const THEME_LABELS: Record<ThemeChoice, string> = {
  dark: "Тёмная",
};

/** Выполняется до отрисовки: сразу выставляет тёмную палитру, без мигания. */
export const themeInitScript = `(function(){try{document.documentElement.dataset.theme='dark';document.documentElement.dataset.themeChoice='dark';localStorage.removeItem('${THEME_STORAGE_KEY}');}catch(e){document.documentElement.dataset.theme='dark';}})();`;
