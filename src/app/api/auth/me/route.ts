import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ user: null, orders: [] });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { id: true, name: true, email: true, createdAt: true },
    });

    if (!user) {
      return NextResponse.json({ user: null, orders: [] });
    }

    const orders = await prisma.order.findMany({
      where: {
        OR: [{ userId: user.id }, { email: user.email }],
      },
      include: {
        items: {
          include: { product: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ user, orders });
  } catch (error) {
    console.error("Auth me error:", error);
    return NextResponse.json({ user: null, orders: [] }, { status: 500 });
  }
}
