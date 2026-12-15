import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';
import { sendOrderConfirmationEmail } from '@/lib/email';

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const session = await getSessionUser();
    
    const firstName = formData.get('firstName') as string;
    const lastName = formData.get('lastName') as string;
    const emailRaw = (formData.get('email') as string | null)?.trim().toLowerCase() || '';
    const email = emailRaw || session?.email || null;
    const documentType = formData.get('documentType') as string;
    const documentNumber = formData.get('documentNumber') as string;
    
    const paymentMethod = formData.get('paymentMethod') as string;
    const paymentBank = formData.get('paymentBank') as string | null;
    const paymentPhone = formData.get('paymentPhone') as string | null;
    const paymentDestDocument = formData.get('paymentDestDocument') as string | null;
    const paymentReference = formData.get('paymentReference') as string;
    
    const shippingMethod = formData.get('shippingMethod') as string || 'PICKUP';
    const shippingZone = formData.get('shippingZone') as string | null;
    const shippingAgency = formData.get('shippingAgency') as string | null;

    const totalUsd = Number(formData.get('totalUsd'));
    const totalBs = Number(formData.get('totalBs'));
    const itemsRaw = formData.get('items') as string;
    const items = JSON.parse(itemsRaw);
    
    const paymentScreenshotPath = formData.get('screenshotUrl') as string | null;
    
    // Check if the user passed valid products
    const order = await prisma.order.create({
      data: {
        userId: session?.userId || null,
        email,
        firstName,
        lastName,
        documentType,
        documentNumber,
        paymentMethod,
        paymentBank,
        paymentPhone,
        paymentDestDocument,
        paymentReference,
        paymentScreenshot: paymentScreenshotPath,
        shippingMethod,
        shippingZone,
        shippingAgency,
        totalUsd,
        totalBs,
        items: {
          create: items.map((item: any) => ({
            productId: item.id,
            quantity: item.quantity,
            price: item.price
          }))
        }
      },
      include: {
        items: {
          include: {
            product: true
          }
        }
      }
    });

    // Deduct stock
    for (const item of items) {
      await prisma.product.update({
        where: { id: item.id },
        data: { stock: { decrement: item.quantity } }
      });
    }

    // Send order confirmation email via Resend
    if (order.email) {
      await sendOrderConfirmationEmail({
        id: order.id,
        email: order.email,
        firstName: order.firstName,
        lastName: order.lastName,
        shippingMethod: order.shippingMethod,
        shippingZone: order.shippingZone,
        shippingAgency: order.shippingAgency,
        paymentMethod: order.paymentMethod,
        paymentReference: order.paymentReference,
        totalUsd: order.totalUsd,
        totalBs: order.totalBs,
        items: order.items.map((it) => ({
          name: it.product?.name || `Producto #${it.productId}`,
          quantity: it.quantity,
          price: it.price,
        })),
      });
    }

    return NextResponse.json({ success: true, orderId: order.id });
  } catch (error) {
    console.error("Checkout error:", error);
    return NextResponse.json({ error: "Failed to process order" }, { status: 500 });
  }
}
