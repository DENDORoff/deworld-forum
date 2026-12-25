/** «Chrome · Windows» вместо сырой строки User-Agent. */
export function describeDevice(userAgent: string | null): string {
  if (!userAgent) return "Неизвестное устройство";
  // Порядок важен: Edge, Opera и Яндекс тоже называют себя Chrome.
  const browser =
    ([
      [/YaBrowser/, "Яндекс Браузер"],
      [/Edg/, "Edge"],
      [/OPR|Opera/, "Opera"],
      [/Firefox|FxiOS/, "Firefox"],
      [/Chrome|CriOS/, "Chrome"],
      [/Safari/, "Safari"],
    ] as const).find(([re]) => re.test(userAgent))?.[1] ?? "Браузер";
  const system =
    ([
      [/iPhone|iPad/, "iOS"],
      [/Android/, "Android"],
      [/Windows/, "Windows"],
      [/Mac OS X/, "macOS"],
      [/Linux/, "Linux"],
    ] as const).find(([re]) => re.test(userAgent))?.[1] ?? "неизвестная система";
  return `${browser} · ${system}`;
}
