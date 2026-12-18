import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getPayment, mercadoPagoEnabled } from "@/lib/mercadopago";

// Notificaciones de Mercado Pago. Usa la service role key (solo en el servidor) porque no hay sesión de usuario.
// TODO al activar pagos: validar la firma x-signature con MP_WEBHOOK_SECRET.
export async function POST(request: NextRequest) {
  if (!mercadoPagoEnabled || !process.env.SUPABASE_SERVICE_ROLE_KEY) return NextResponse.json({ ok: false }, { status: 501 });
  const body = (await request.json().catch(() => null)) as { type?: string; data?: { id?: string } } | null;
  if (body?.type !== "payment" || !body.data?.id) return NextResponse.json({ ok: true });

  const payment = await getPayment(body.data.id);
  if (!payment) return NextResponse.json({ ok: false }, { status: 400 });

  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY);
  const status = payment.status === "approved" ? "aprobado" : payment.status === "refunded" ? "reintegrado" : "pendiente";
  await admin.from("bookings").update({ payment_status: status, mp_payment_id: String(payment.id) }).eq("id", payment.external_reference);
  return NextResponse.json({ ok: true });
}
