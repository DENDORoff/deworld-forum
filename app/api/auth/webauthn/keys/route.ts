/** Список ключей аутентификации пользователя (без публичных ключей). */
import { getServerSession } from "@/lib/server-auth";
import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET(): Promise<Response> {
  const session = await getServerSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  }

  const keys = await prisma.webauthnKey.findMany({
    where: { userId: session.user.id },
    select: {
      id: true,
      name: true,
      createdAt: true,
      lastUsedAt: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(keys);
}
