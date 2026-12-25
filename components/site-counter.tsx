"use client";

import { useEffect, useRef, useState } from "react";

const MIN_DIGITS = 7;

/** Общий счётчик просмотров сайта: неоновое табло в подвале. */
export function SiteCounter() {
  const [views, setViews] = useState<number | null>(null);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    let visible = false;
    const load = () => {
      if (!visible) return;
      void fetch("/api/views", { cache: "no-store" })
        .then((res) => (res.ok ? (res.json() as Promise<{ views: number | null }>) : null))
        .then((data) => {
          if (!cancelled && typeof data?.views === "number") setViews(data.views);
        })
        .catch(() => {});
    };
    // Подвал видят не все: запрос уходит, только когда до него докрутили.
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        load();
      },
      { rootMargin: "200px" },
    );
    if (root.current) observer.observe(root.current);
    window.addEventListener("dw:view", load);
    return () => {
      cancelled = true;
      observer.disconnect();
      window.removeEventListener("dw:view", load);
    };
  }, []);

  const digits = (views === null ? "" : String(views)).padStart(MIN_DIGITS, "0").split("");
  const firstReal = views === null ? digits.length : digits.length - String(views).length;

  return (
    <div ref={root}>
      <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
        Просмотров сайта
      </p>
      <div
        className="mt-2 inline-flex gap-1"
        role="img"
        aria-label={views === null ? "Счётчик загружается" : `Просмотров сайта: ${views}`}
      >
        {digits.map((digit, index) => (
          <span
            key={digits.length - index}
            className={`counter-digit ${index < firstReal ? "is-idle" : ""}`}
          >
            {digit}
          </span>
        ))}
      </div>
    </div>
  );
}
