"use client";

import { useEffect } from "react";
import Lenis from "lenis";

/**
 * Поведение сайта, которое нельзя выразить одним CSS:
 *  - инерционная прокрутка (Lenis) с уважением к prefers-reduced-motion;
 *  - скрытие шапки при прокрутке вниз и возврат при прокрутке вверх;
 *  - мягкое появление блоков с классом .reveal.
 *
 * Компонент ничего не рисует и подключается один раз в layout.
 */
export function SiteBehavior() {
  useEffect(() => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    // ── Инерционная прокрутка ────────────────────────────────────────────
    // autoRaf: Lenis сам крутит цикл анимации; anchors: плавный переход
    // по #ссылкам внутри страницы; respectReducedMotion включён по умолчанию.
    // lerp вместо duration — короткий инерционный хвост, как в dendoroff.github.io:
    // прокрутка догоняет колесо почти сразу, но без резких рывков.
    const lenis = new Lenis({
      lerp: 0.12,
      smoothWheel: true,
      wheelMultiplier: 1.15,
      touchMultiplier: 1.5,
      autoRaf: true,
      anchors: true,
    });

    // ── Шапка: прячется вниз, возвращается вверх ─────────────────────────
    // Шапка живёт в Suspense-границе и может появиться позже эффекта,
    // поэтому ищем её лениво при каждом скролле.
    let header: HTMLElement | null = null;
    let lastY = window.scrollY;

    const onScroll = () => {
      header ??= document.querySelector<HTMLElement>("[data-site-header]");
      const y = window.scrollY;
      if (!header) return;

      header.dataset.scrolled = y > 8 ? "true" : "false";

      const goingDown = y > lastY + 4;
      const goingUp = y < lastY - 4;
      const nearTop = y < 96;
      // Не скрываем шапку, пока в ней есть фокус (например, открыто меню).
      const busy = header.contains(document.activeElement);

      if (nearTop || goingUp || busy) {
        header.classList.remove("is-hidden");
      } else if (goingDown && y > 140) {
        header.classList.add("is-hidden");
      }
      lastY = y;
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    // ── Появление блоков ─────────────────────────────────────────────────
    let observer: IntersectionObserver | null = null;
    let mutations: MutationObserver | null = null;

    if (!reduceMotion) {
      document.documentElement.dataset.revealReady = "true";

      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              observer?.unobserve(entry.target);
            }
          }
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
      );

      const observeAll = (root: ParentNode) => {
        root.querySelectorAll<HTMLElement>(".reveal:not(.is-visible)").forEach((node) => {
          observer?.observe(node);
        });
      };

      observeAll(document);

      // Контент страниц приходит стримингом — ловим новые блоки.
      mutations = new MutationObserver((records) => {
        for (const record of records) {
          for (const node of record.addedNodes) {
            if (!(node instanceof HTMLElement)) continue;
            if (node.classList.contains("reveal")) observer?.observe(node);
            observeAll(node);
          }
        }
      });
      mutations.observe(document.body, { childList: true, subtree: true });
    }

    return () => {
      window.removeEventListener("scroll", onScroll);
      lenis.destroy();
      observer?.disconnect();
      mutations?.disconnect();
      delete document.documentElement.dataset.revealReady;
    };
  }, []);

  return null;
}
