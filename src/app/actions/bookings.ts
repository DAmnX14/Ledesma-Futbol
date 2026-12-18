"use server";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { insert, one, update } from "@/lib/db";
import { opt, requireUser, str } from "@/lib/auth";
import { createDepositPreference } from "@/lib/mercadopago";
import { openingHours, priceFor } from "@/lib/queries";
import { localDate, localTime } from "@/lib/time";
import type { BookingStatus } from "@/lib/types";

/** El usuario reserva un turno de una hora. El precio lo calcula el servidor. */
export async function createBooking(form: FormData) {
  const field = await one("fields", { id: str(form, "field_id") });
  const complex = field ? await one("complexes", { id: field.complex_id }) : null;
  if (!field || !complex || !field.is_active) redirect("/canchas");
  const back = `/canchas/${complex.slug}?fecha=${str(form, "date")}`;
  const user = await requireUser(back);

  const starts = new Date(str(form, "starts_at"));
  if (Number.isNaN(starts.getTime()) || starts.getTime() < Date.now()) redirect(`${back}&error=${encodeURIComponent("Ese horario ya pasó.")}`);
  const hour = localTime(starts.toISOString());
  if (!openingHours(complex).includes(hour)) redirect(`${back}&error=${encodeURIComponent("El complejo no abre en ese horario.")}`);

  const matchId = opt(form, "match_id");
  const { data, error } = await insert("bookings", {
    field_id: field.id, user_id: user.id,
    starts_at: starts.toISOString(), ends_at: new Date(starts.getTime() + 3600_000).toISOString(),
    status: "pendiente", price: priceFor(field, localDate(starts.toISOString()), hour), is_paid: false,
    deposit_amount: complex.deposit_amount, payment_status: complex.deposit_amount > 0 ? "pendiente" : "sin_pago",
    match_id: matchId, contact_name: opt(form, "contact_name") ?? user.full_name, notes: opt(form, "notes"),
    mp_preference_id: null, mp_payment_id: null,
  });
  // La base rechaza dos reservas superpuestas (constraint de exclusión): mostramos el motivo
  if (error || !data) redirect(`${back}&error=${encodeURIComponent(error ?? "No se pudo reservar.")}`);

  if (matchId) await update("matches", { id: matchId }, { field_id: field.id, venue_text: null });

  // Seña con Mercado Pago (solo si está configurado y el complejo pide seña)
  const h = await headers();
  const pref = await createDepositPreference({
    bookingId: data.id, title: `Seña ${complex.name} · ${field.name}`, amount: complex.deposit_amount,
    baseUrl: `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`,
  });
  if (pref) {
    await update("bookings", { id: data.id }, { mp_preference_id: pref.id });
    redirect(pref.init_point);
  }
  revalidatePath(`/canchas/${complex.slug}`);
  redirect("/perfil/reservas?nueva=1");
}

export async function cancelBooking(form: FormData) {
  const user = await requireUser("/perfil/reservas");
  const booking = await one("bookings", { id: str(form, "id") });
  if (!booking || booking.user_id !== user.id) return;
  await update("bookings", { id: booking.id }, { status: "cancelada" });
  revalidatePath("/perfil/reservas");
}

async function assertFieldOwner(bookingId: string, userId: string) {
  const booking = await one("bookings", { id: bookingId });
  const field = booking ? await one("fields", { id: booking.field_id }) : null;
  const complex = field ? await one("complexes", { id: field.complex_id }) : null;
  const me = await one("profiles", { id: userId });
  if (!booking || !complex || (complex.owner_id !== userId && !me?.is_admin)) throw new Error("No es una reserva de tu complejo");
  return booking;
}

/** Dueño: aceptar, rechazar o marcar como pagada. */
export async function manageBooking(form: FormData) {
  const user = await requireUser("/panel/reservas");
  const booking = await assertFieldOwner(str(form, "id"), user.id);
  const action = str(form, "action");
  if (action === "pagada") await update("bookings", { id: booking.id }, { is_paid: !booking.is_paid });
  else if (["confirmada", "rechazada", "cancelada"].includes(action)) {
    const { error } = await update("bookings", { id: booking.id }, { status: action as BookingStatus });
    if (error) redirect(`/panel/reservas?error=${encodeURIComponent(error)}`);
  }
  revalidatePath("/panel", "layout");
}

/** Dueño: reserva manual (alguien que llamó o escribió por WhatsApp). Queda confirmada. */
export async function ownerBooking(form: FormData) {
  const user = await requireUser("/panel");
  const field = await one("fields", { id: str(form, "field_id") });
  const complex = field ? await one("complexes", { id: field.complex_id }) : null;
  if (!field || !complex || complex.owner_id !== user.id) throw new Error("Cancha inválida");
  const starts = new Date(str(form, "starts_at"));
  const back = `/panel/complejos/${complex.id}?fecha=${localDate(starts.toISOString())}`;
  const { data, error } = await insert("bookings", {
    field_id: field.id, user_id: user.id, starts_at: starts.toISOString(), ends_at: new Date(starts.getTime() + 3600_000).toISOString(),
    status: "pendiente", price: priceFor(field, localDate(starts.toISOString()), localTime(starts.toISOString())), is_paid: false,
    deposit_amount: 0, payment_status: "sin_pago", contact_name: opt(form, "contact_name") ?? "Reserva por teléfono",
    notes: opt(form, "notes"), match_id: null, mp_preference_id: null, mp_payment_id: null,
  });
  if (error || !data) redirect(`${back}&error=${encodeURIComponent(error ?? "No se pudo reservar.")}`);
  await update("bookings", { id: data.id }, { status: "confirmada" });
  revalidatePath("/panel", "layout");
  redirect(back);
}
