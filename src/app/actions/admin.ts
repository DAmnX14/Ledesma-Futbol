"use server";
import { revalidatePath } from "next/cache";
import { one, remove, update } from "@/lib/db";
import { requireUser, str } from "@/lib/auth";

async function requireAdmin() {
  const user = await requireUser("/admin");
  if (!user.is_admin) throw new Error("Solo administradores");
  return user;
}

export async function toggleFeatured(form: FormData) {
  await requireAdmin();
  const c = await one("complexes", { id: str(form, "id") });
  if (c) await update("complexes", { id: c.id }, { is_featured: !c.is_featured });
  revalidatePath("/", "layout");
}

export async function toggleAdmin(form: FormData) {
  const me = await requireAdmin();
  const p = await one("profiles", { id: str(form, "id") });
  if (p && p.id !== me.id) await update("profiles", { id: p.id }, { is_admin: !p.is_admin });
  revalidatePath("/admin");
}

/** Moderación: borrar contenido inapropiado. RLS solo lo permite a administradores. */
export async function moderateDelete(form: FormData) {
  await requireAdmin();
  const id = str(form, "id");
  const kind = str(form, "kind");
  if (kind === "aviso") await remove("player_requests", { id });
  if (kind === "busqueda") await remove("team_search_posts", { id });
  if (kind === "equipo") await remove("teams", { id });
  if (kind === "torneo") await remove("tournaments", { id });
  revalidatePath("/", "layout");
}
