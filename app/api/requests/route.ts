import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if ((session.user as any).role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const items = await prisma.storeRequest.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      url: true,
      country: true,
      status: true,
      createdAt: true,
      emailSnapshot: true,
      userId: true,
    },
  });

  return NextResponse.json(items);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as
    | { name?: string; url?: string; country?: string }
    | null;

  const name = (body?.name ?? "").trim();
  const url = (body?.url ?? "").trim();
  const country = (body?.country ?? "").trim();

  if (!name || !url || !country) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  const userId = Number((session.user as any).id);
  if (!Number.isFinite(userId)) {
    return NextResponse.json({ error: "Bad session user id" }, { status: 400 });
  }

  const created = await prisma.storeRequest.create({
    data: {
      name,
      url,
      country,
      userId,
      emailSnapshot: (session.user as any).email ?? "",
    },
    select: {
      id: true,
      name: true,
      url: true,
      country: true,
      status: true,
      createdAt: true,
      emailSnapshot: true,
    },
  });

  return NextResponse.json(created, { status: 201 });
}
