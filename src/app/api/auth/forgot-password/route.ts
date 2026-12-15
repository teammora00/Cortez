import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateResetCode, hashResetCode } from "@/lib/auth";
import { sendPasswordResetCodeEmail } from "@/lib/email";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Ingresa un correo electrónico válido." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });
    // Avoid leaking whether an email exists if not registered
    if (!user) {
      return NextResponse.json({
        success: true,
        message: "Si el correo está registrado, te enviamos un código de 6 dígitos.",
      });
    }

    const code = generateResetCode();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

    // Invalidate previous unused codes for this email
    await prisma.passwordResetCode.updateMany({
      where: { email, used: false },
      data: { used: true },
    });

    await prisma.passwordResetCode.create({
      data: {
        email,
        codeHash: hashResetCode(code),
        expiresAt,
      },
    });

    await sendPasswordResetCodeEmail({
      email,
      name: user.name,
      code,
    });

    return NextResponse.json({
      success: true,
      message: "Te enviamos un código de 6 dígitos a tu correo electrónico.",
    });
  } catch (error: any) {
    console.error("Forgot password error:", error);
    return NextResponse.json(
      { error: error?.message || "No se pudo enviar el código de recuperación." },
      { status: 500 }
    );
  }
}
