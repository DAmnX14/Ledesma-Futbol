"use server";
import { revalidatePath } from "next/cache";
import { list, update } from "@/lib/db";
import { opt, requireUser, str } from "@/lib/auth";
import type { FormState } from "@/components/form";
import type { AvailabilitySlot, Foot, Level, Position } from "@/lib/types";

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("/perfil");
  const full_name = str(form, "full_name");
  if (!full_name) return { error: "El nombre no puede quedar vacío." };
  const whatsapp = str(form, "whatsapp").replace(/\D/g, "") || null;
  if (whatsapp && (whatsapp.length < 10 || whatsapp.length > 15)) return { error: "Revisá el número de WhatsApp." };

  const availability: AvailabilitySlot[] = [];
  for (let d = 0; d < 7; d++) {
    if (form.get(`day_${d}`) === "on") availability.push({ day: d, from: str(form, `from_${d}`) || "20:00", to: str(form, `to_${d}`) || "23:00" });
  }
  const { error } = await update("profiles", { id: user.id }, {
    full_name,
    nickname: opt(form, "nickname"),
    birth_date: opt(form, "birth_date"),
    position: (opt(form, "position") as Position | null),
    foot: (opt(form, "foot") as Foot | null),
    level: (opt(form, "level") as Level | null),
    zone: opt(form, "zone"),
    whatsapp: whatsapp && !whatsapp.startsWith("54") ? `549${whatsapp}` : whatsapp,
    show_whatsapp: form.get("show_whatsapp") === "on" && Boolean(whatsapp),
    is_available: form.get("is_available") === "on",
    availability,
    ...(str(form, "avatar_url") ? { avatar_url: str(form, "avatar_url") } : {}),
  });
  if (error) return { error };
  revalidatePath("/", "layout");
  return { ok: "Perfil actualizado." };
}

export async function toggleAvailable() {
  const user = await requireUser("/perfil");
  await update("profiles", { id: user.id }, { is_available: !user.is_available });
  revalidatePath("/", "layout");
}

export async function markNotificationsRead() {
  const user = await requireUser("/notificaciones");
  const unread = (await list("notifications", { user_id: user.id })).filter((n) => !n.read_at);
  if (unread.length) await update("notifications", { id: unread.map((n) => n.id) }, { read_at: new Date().toISOString() });
  revalidatePath("/", "layout");
}
