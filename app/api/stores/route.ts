import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const stores = await prisma.store.findMany({
    where: { approved: true },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(stores);
}