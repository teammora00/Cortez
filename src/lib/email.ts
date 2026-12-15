import { Resend } from "resend";

const FROM_EMAIL = process.env.RESEND_FROM_EMAIL || "Cortez <onboarding@resend.dev>";

function getResendClient() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  return new Resend(apiKey);
}

const STATUS_META: Record<string, { label: string; color: string; message: string }> = {
  PENDING: {
    label: "Pendiente por aprobación",
    color: "#d97706",
    message: "Hemos recibido tu pedido y estamos verificando tu pago. Te avisaremos en cuanto sea aprobado.",
  },
  ACCEPTED: {
    label: "Pedido Aprobado",
    color: "#0284c7",
    message: "¡Tu pago ha sido confirmado! Estamos preparando tus lentes Cortez con el máximo cuidado.",
  },
  SHIPPING: {
    label: "Envío en Proceso",
    color: "#4f46e5",
    message: "Tu pedido ya está en camino. Muy pronto recibirás tus productos.",
  },
  DELIVERED: {
    label: "Entregado",
    color: "#16a34a",
    message: "Tu pedido ha sido entregado. ¡Gracias por elegir Cortez Eyewear!",
  },
  REJECTED: {
    label: "Pago / Pedido Rechazado",
    color: "#dc2626",
    message:
      "No pudimos verificar tu pago o procesar el pedido. Por favor contáctanos para revisar los detalles de tu referencia.",
  },
};

const SHIPPING_LABELS: Record<string, string> = {
  PICKUP: "Retiro en Tienda / Pickup",
  DELIVERY_VALENCIA: "Delivery Local (Valencia)",
  ENVIOS_NACIONALES: "Envío Nacional",
};

const PAYMENT_LABELS: Record<string, string> = {
  PAGO_MOVIL: "Pago Móvil",
  TRANSFERENCIA: "Transferencia Bancaria",
  ZELLE: "Zelle",
  BINANCE: "Binance Pay / USDT",
  EFECTIVO: "Efectivo",
};

function wrapEmailLayout(title: string, badgeText: string, badgeColor: string, bodyHtml: string) {
  return `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    </head>
    <body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#111827;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
        <tr>
          <td align="center">
            <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:10px;overflow:hidden;border:1px solid #e4e4e7;">
              <tr>
                <td style="background:#0b0b0c;padding:24px 28px;border-bottom:4px solid #d97706;">
                  <table width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td>
                        <div style="color:#ffffff;font-size:22px;font-weight:800;letter-spacing:2px;">CORTEZ</div>
                        <div style="color:#f59e0b;font-size:10px;font-weight:700;letter-spacing:1.5px;margin-top:2px;">EYEWEAR &amp; ACCESSORIES</div>
                      </td>
                      <td align="right">
                        <span style="display:inline-block;background:${badgeColor};color:#ffffff;font-size:11px;font-weight:700;padding:5px 10px;border-radius:6px;text-transform:uppercase;">
                          ${badgeText}
                        </span>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
              <tr>
                <td style="padding:28px;">
                  <h1 style="margin:0 0 12px 0;font-size:20px;font-weight:800;color:#111827;">${title}</h1>
                  ${bodyHtml}
                </td>
              </tr>
              <tr>
                <td style="background:#fafafa;padding:18px 28px;border-top:1px solid #e4e4e7;text-align:center;font-size:12px;color:#71717a;">
                  © ${new Date().getFullYear()} Cortez Eyewear. Este es un correo automático, gracias por tu compra.
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;
}

export async function sendOrderConfirmationEmail(order: {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  shippingMethod: string;
  shippingZone?: string | null;
  shippingAgency?: string | null;
  paymentMethod: string;
  paymentReference: string;
  totalUsd: number;
  totalBs: number;
  items: Array<{ name: string; quantity: number; price: number }>;
}) {
  const resend = getResendClient();
  if (!resend || !order.email) {
    console.warn("Resend not configured or order has no email; skipping confirmation email.");
    return;
  }

  const itemsHtml = order.items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #f4f4f5;font-size:14px;color:#111827;">
          <strong>${item.name}</strong><br />
          <span style="font-size:12px;color:#71717a;">Cantidad: ${item.quantity}</span>
        </td>
        <td align="right" style="padding:10px 0;border-bottom:1px solid #f4f4f5;font-size:14px;font-weight:700;color:#111827;">
          €${(Number(item.price) * Number(item.quantity)).toFixed(2)}
        </td>
      </tr>`
    )
    .join("");

  const shippingDetail = [
    SHIPPING_LABELS[order.shippingMethod] || order.shippingMethod,
    order.shippingZone ? `Zona: ${order.shippingZone}` : "",
    order.shippingAgency ? `Agencia: ${order.shippingAgency}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  const bodyHtml = `
    <p style="margin:0 0 18px 0;font-size:14px;color:#3f3f46;line-height:1.5;">
      Hola <strong>${order.firstName} ${order.lastName}</strong>, hemos recibido tu orden <strong>#CORTEZ-${order.id}</strong>.
      Actualmente está pendiente por verificación de pago.
    </p>
    <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;padding:14px 16px;margin-bottom:20px;font-size:13px;line-height:1.6;">
      <div><strong>Entrega:</strong> ${shippingDetail}</div>
      <div><strong>Método de pago:</strong> ${PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod}</div>
      <div><strong>Referencia:</strong> ${order.paymentReference}</div>
    </div>
    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:18px;">
      ${itemsHtml}
    </table>
    <div style="background:#0b0b0c;color:#ffffff;border-radius:8px;padding:16px 20px;">
      <div style="font-size:16px;font-weight:800;">TOTAL: €${Number(order.totalUsd).toFixed(2)} EUR</div>
      <div style="font-size:13px;color:#f59e0b;font-weight:700;margin-top:4px;">
        Equivalente BCV: Bs. ${Number(order.totalBs).toLocaleString("es-VE", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}
      </div>
    </div>
  `;

  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: order.email,
      subject: `Confirmación de Orden #CORTEZ-${order.id}`,
      html: wrapEmailLayout(
        `¡Gracias por tu pedido! (#CORTEZ-${order.id})`,
        "Recibido",
        "#d97706",
        bodyHtml
      ),
    });
  } catch (err) {
    console.error("Error sending order confirmation email:", err);
  }
}

export async function sendOrderStatusEmail(order: {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  status: string;
  totalUsd: number;
  totalBs: number;
}) {
  const resend = getResendClient();
  if (!resend || !order.email) return;

  const meta = STATUS_META[order.status];
  if (!meta) return; // Ignore ARCHIVED or unknown internal states

  const bodyHtml = `
    <p style="margin:0 0 14px 0;font-size:14px;color:#3f3f46;line-height:1.6;">
      Hola <strong>${order.firstName} ${order.lastName}</strong>, te informamos que el estado de tu orden
      <strong>#CORTEZ-${order.id}</strong> ha sido actualizado:
    </p>
    <div style="background:#f9fafb;border-left:4px solid ${meta.color};border-radius:6px;padding:14px 16px;margin-bottom:20px;">
      <div style="font-size:15px;font-weight:800;color:${meta.color};text-transform:uppercase;">${meta.label}</div>
      <div style="font-size:14px;color:#3f3f46;margin-top:6px;line-height:1.5;">${meta.message}</div>
    </div>
    <div style="font-size:13px;color:#52525b;">
      <strong>Total del pedido:</strong> €${Number(order.totalUsd).toFixed(2)} EUR / Bs. ${Number(
        order.totalBs
      ).toLocaleString("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
    </div>
  `;

  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: order.email,
      subject: `Actualización de tu orden #CORTEZ-${order.id}: ${meta.label}`,
      html: wrapEmailLayout(`Actualización de Pedido #CORTEZ-${order.id}`, meta.label, meta.color, bodyHtml),
    });
  } catch (err) {
    console.error("Error sending order status email:", err);
  }
}

export async function sendPasswordResetCodeEmail(params: {
  email: string;
  name?: string;
  code: string;
}) {
  const resend = getResendClient();
  if (!resend) {
    throw new Error("RESEND_API_KEY no está configurada en el servidor.");
  }

  const bodyHtml = `
    <p style="margin:0 0 16px 0;font-size:14px;color:#3f3f46;line-height:1.6;">
      Hola${params.name ? ` <strong>${params.name}</strong>` : ""}, recibimos una solicitud para restablecer la contraseña de tu cuenta en <strong>Cortez</strong>.
    </p>
    <p style="margin:0 0 12px 0;font-size:14px;color:#3f3f46;">
      Usa el siguiente código de verificación (expira en <strong>15 minutos</strong>):
    </p>
    <div style="background:#0b0b0c;color:#f59e0b;border-radius:10px;padding:20px;text-align:center;font-size:32px;font-weight:800;letter-spacing:10px;margin:20px 0;">
      ${params.code}
    </div>
    <p style="margin:16px 0 0 0;font-size:12px;color:#71717a;line-height:1.5;">
      Si no solicitaste este código, puedes ignorar este correo de forma segura. Tu contraseña seguirá siendo la misma.
    </p>
  `;

  const result = await resend.emails.send({
    from: FROM_EMAIL,
    to: params.email,
    subject: `Código de recuperación Cortez: ${params.code}`,
    html: wrapEmailLayout("Recupera tu contraseña", "Código de seguridad", "#d97706", bodyHtml),
  });

  if (result.error) {
    throw new Error(result.error.message || "Error enviando el correo con Resend");
  }
}
