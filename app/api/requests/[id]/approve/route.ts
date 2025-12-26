import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if ((session.user as any).role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const requestId = Number(params.id);
  if (!Number.isFinite(requestId)) {
    return NextResponse.json({ error: "Bad id" }, { status: 400 });
  }

  const request = await prisma.storeRequest.update({
    where: { id: requestId },
    data: { status: "APPROVED" },
  });

  await prisma.store.create({
    data: {
      name: request.name,
      url: request.url,
      country: request.country,
      ownerId: request.userId,
      approved: true,
    },
  });

  return NextResponse.json({ ok: true });
}
