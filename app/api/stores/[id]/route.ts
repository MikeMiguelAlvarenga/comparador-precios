import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  const body = await req.json();

  const store = await prisma.store.update({
    where: { id: Number(params.id) },
    data: {
      name: body.name ?? undefined,
      url: body.url ?? undefined,
      country: body.country ?? undefined,
      approved: body.approved ?? undefined,
    },
  });

  return NextResponse.json(store);
}

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } }
) {
  await prisma.store.delete({ where: { id: Number(params.id) } });
  return NextResponse.json({ ok: true });
}