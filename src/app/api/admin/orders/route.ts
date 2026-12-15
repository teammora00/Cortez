import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendOrderStatusEmail } from '@/lib/email';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const orders = await prisma.order.findMany({
      include: {
        items: {
          include: {
            product: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });
    return NextResponse.json({ orders });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { orderId, status } = body;
    
    if (!orderId || !status) throw new Error("Invalid request");
    
    const existing = await prisma.order.findUnique({ where: { id: Number(orderId) } });

    const order = await prisma.order.update({
      where: { id: Number(orderId) },
      data: { status }
    });

    if (order.email && existing?.status !== status) {
      await sendOrderStatusEmail({
        id: order.id,
        email: order.email,
        firstName: order.firstName,
        lastName: order.lastName,
        status: order.status,
        totalUsd: order.totalUsd,
        totalBs: order.totalBs,
      });
    }
    
    return NextResponse.json({ success: true, order });
  } catch (error) {
    return NextResponse.json({ error: "Failed to update order" }, { status: 500 });
  }
}
