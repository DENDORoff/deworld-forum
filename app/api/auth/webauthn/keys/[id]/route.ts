/** Удаление ключа аутентификации. */
import { getServerSession } from "@/lib/server-auth";
import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  const session = await getServerSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  }

  const key = await prisma.webauthnKey.findUnique({
    where: { id },
    select: { userId: true },
  });
  if (!key || key.userId !== session.user.id) {
    return NextResponse.json({ error: "Ключ не найден" }, { status: 404 });
  }

  await prisma.webauthnKey.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
