import "server-only";

/**
 * Integración preparada con Mercado Pago (Checkout Pro) para cobrar la seña de una reserva.
 * Se activa sola cuando existe MP_ACCESS_TOKEN; mientras tanto las reservas se confirman sin pago online.
 *
 * Flujo previsto:
 * 1. createDepositPreference() crea la preferencia y devuelve el link de pago (init_point).
 * 2. Mercado Pago notifica a /api/mercadopago/webhook → se consulta el pago y se marca la reserva
 *    con payment_status = 'aprobado' (y is_paid si la seña cubre el total).
 */
export const mercadoPagoEnabled = Boolean(process.env.MP_ACCESS_TOKEN);

export async function createDepositPreference(input: {
  bookingId: string; title: string; amount: number; payerEmail?: string; baseUrl: string;
}): Promise<{ id: string; init_point: string } | null> {
  if (!mercadoPagoEnabled || input.amount <= 0) return null;
  const res = await fetch("https://api.mercadopago.com/checkout/preferences", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      items: [{ title: input.title, quantity: 1, unit_price: input.amount, currency_id: "ARS" }],
      external_reference: input.bookingId,
      payer: input.payerEmail ? { email: input.payerEmail } : undefined,
      back_urls: {
        success: `${input.baseUrl}/perfil/reservas?pago=ok`,
        failure: `${input.baseUrl}/perfil/reservas?pago=error`,
        pending: `${input.baseUrl}/perfil/reservas?pago=pendiente`,
      },
      auto_return: "approved",
      notification_url: `${input.baseUrl}/api/mercadopago/webhook`,
    }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { id: string; init_point: string };
  return { id: data.id, init_point: data.init_point };
}

export async function getPayment(paymentId: string) {
  const res = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
    headers: { Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}` },
  });
  if (!res.ok) return null;
  return (await res.json()) as { id: number; status: string; external_reference: string; transaction_amount: number };
}
