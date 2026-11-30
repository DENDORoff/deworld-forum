import Link from "next/link";
import Image from "next/image";

import { cn } from "@/lib/utils";

/** Логотип DEWORLD: фирменный аватар «DW» в стиле кубика Minecraft + словесный знак. */
export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <Link
      href="/"
      aria-label="DEWORLD — на главную"
      className={cn("focus-ring group flex items-center gap-2.5", className)}
    >
      <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-espresso ring-1 ring-orange-200/40 transition-transform duration-200 group-hover:scale-[1.03]">
        <Image
          src="/brand/dw-avatar.svg"
          alt="DEWORLD"
          width={40}
          height={40}
          className="h-9 w-9 object-contain"
          priority
          decoding="async"
        />
      </span>
      {!compact && (
        <span className="font-display text-[1.35rem] leading-none tracking-wide text-stone-900">
          DEWORLD
        </span>
      )}
    </Link>
  );
}
