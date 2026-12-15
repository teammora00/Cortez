import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, hashResetCode, setSessionCookie } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();
    const code = String(body.code || "").trim();
    const newPassword = String(body.newPassword || "");

    if (!email || !code || !newPassword) {
      return NextResponse.json(
        { error: "Completa el correo, el código y la nueva contraseña." },
        { status: 400 }
      );
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: "La nueva contraseña debe tener al menos 6 caracteres." },
        { status: 400 }
      );
    }

    const codeHash = hashResetCode(code);

    const record = await prisma.passwordResetCode.findFirst({
      where: {
        email,
        codeHash,
        used: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!record) {
      return NextResponse.json(
        { error: "Código inválido o expirado. Solicita uno nuevo." },
        { status: 400 }
      );
    }

    const user = await prisma.user.update({
      where: { email },
      data: { passwordHash: hashPassword(newPassword) },
      select: { id: true, name: true, email: true },
    });

    await prisma.passwordResetCode.update({
      where: { id: record.id },
      data: { used: true },
    });

    await setSessionCookie(user);

    return NextResponse.json({
      success: true,
      message: "Contraseña actualizada correctamente.",
      user,
    });
  } catch (error) {
    console.error("Reset password error:", error);
    return NextResponse.json(
      { error: "No se pudo actualizar la contraseña. Intenta nuevamente." },
      { status: 500 }
    );
  }
}
