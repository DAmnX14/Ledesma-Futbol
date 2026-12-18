"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { insert, one, remove, update } from "@/lib/db";
import { num, opt, requireUser, str } from "@/lib/auth";
import { slugify } from "@/lib/labels";
import { toInstant } from "@/lib/time";
import type { FormState } from "@/components/form";
import type { Complex, Modality, Surface } from "@/lib/types";

async function assertOwner(complexId: string, userId: string) {
  const c = await one("complexes", { id: complexId });
  const me = await one("profiles", { id: userId });
  if (!c || (c.owner_id !== userId && !me?.is_admin)) throw new Error("No es tu complejo");
  return c;
}

function complexFields(form: FormData): Partial<Complex> | string {
  const whatsapp = str(form, "whatsapp").replace(/\D/g, "");
  const normalized = whatsapp.startsWith("54") ? whatsapp : `549${whatsapp}`;
  if (normalized.length < 12 || normalized.length > 15) return "El WhatsApp es obligatorio: cargalo con característica (ej: 3886123456).";
  const name = str(form, "name");
  if (name.length < 3) return "Poné el nombre del complejo.";
  if (!str(form, "address")) return "Poné la dirección.";
  return {
    name, address: str(form, "address"), neighborhood: opt(form, "neighborhood"), whatsapp: normalized,
    description: opt(form, "description"), services: form.getAll("services").map(String),
    lat: num(form, "lat"), lng: num(form, "lng"),
    opens_at: `${str(form, "opens_at") || "09:00"}:00`.slice(0, 8), closes_at: `${str(form, "closes_at") || "00:00"}:00`.slice(0, 8),
    deposit_amount: num(form, "deposit_amount") ?? 0,
    ...(form.getAll("photos").filter(Boolean).length ? { photos: form.getAll("photos").map(String).filter(Boolean) } : {}),
  };
}

export async function createComplex(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("/panel");
  const data = complexFields(form);
  if (typeof data === "string") return { error: data };
  const { data: c, error } = await insert("complexes", { ...data, owner_id: user.id, slug: slugify(data.name!), is_featured: false, photos: data.photos ?? [] });
  if (error || !c) return { error: error ?? "No se pudo registrar el complejo." };
  redirect(`/panel/complejos/${c.id}?nuevo=1`);
}

export async function updateComplex(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("/panel");
  const c = await assertOwner(str(form, "complex_id"), user.id);
  const data = complexFields(form);
  if (typeof data === "string") return { error: data };
  const { error } = await update("complexes", { id: c.id }, data);
  if (error) return { error };
  revalidatePath("/canchas", "layout");
  revalidatePath(`/panel/complejos/${c.id}`);
  return { ok: "Datos guardados." };
}

export async function saveField(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("/panel");
  const c = await assertOwner(str(form, "complex_id"), user.id);
  const price = num(form, "price_per_hour");
  if (!price || price <= 0) return { error: "Cargá el precio por hora." };
  const data = {
    name: str(form, "name") || "Cancha", modality: str(form, "modality") as Modality, surface: str(form, "surface") as Surface,
    is_covered: form.get("is_covered") === "on", price_per_hour: price, price_night: num(form, "price_night"),
    price_weekend: num(form, "price_weekend"), night_from: `${str(form, "night_from") || "20:00"}:00`.slice(0, 8),
  };
  const id = str(form, "field_id");
  const { error } = id
    ? await update("fields", { id, complex_id: c.id }, data)
    : await insert("fields", { ...data, complex_id: c.id, is_active: true });
  if (error) return { error };
  revalidatePath(`/panel/complejos/${c.id}`);
  return { ok: id ? "Cancha actualizada." : "Cancha agregada." };
}

export async function toggleField(form: FormData) {
  const user = await requireUser("/panel");
  const f = await one("fields", { id: str(form, "field_id") });
  if (!f) return;
  await assertOwner(f.complex_id, user.id);
  await update("fields", { id: f.id }, { is_active: !f.is_active });
  revalidatePath(`/panel/complejos/${f.complex_id}`);
}

/** Bloquear un turno (mantenimiento, escuelita, etc.). */
export async function blockSlot(form: FormData) {
  const user = await requireUser("/panel");
  const f = await one("fields", { id: str(form, "field_id") });
  if (!f) return;
  await assertOwner(f.complex_id, user.id);
  const date = str(form, "date");
  const starts = str(form, "starts_at") || toInstant(date, str(form, "from"));
  const hours = Math.max(1, Number(str(form, "hours")) || 1);
  const ends = new Date(new Date(starts).getTime() + hours * 3600_000).toISOString();
  const { error } = await insert("field_blocks", { field_id: f.id, starts_at: new Date(starts).toISOString(), ends_at: ends, reason: opt(form, "reason") });
  const back = `/panel/complejos/${f.complex_id}?fecha=${date}`;
  if (error) redirect(`${back}&error=${encodeURIComponent(error.includes("reservado") ? "Ese horario se superpone con otro bloqueo." : error)}`);
  revalidatePath(back);
  redirect(back);
}

export async function unblockSlot(form: FormData) {
  const user = await requireUser("/panel");
  const b = await one("field_blocks", { id: str(form, "block_id") });
  const f = b ? await one("fields", { id: b.field_id }) : null;
  if (!b || !f) return;
  await assertOwner(f.complex_id, user.id);
  await remove("field_blocks", { id: b.id });
  revalidatePath(`/panel/complejos/${f.complex_id}`);
}
