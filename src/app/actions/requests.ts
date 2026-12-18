"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { insert, list, one, remove, update } from "@/lib/db";
import { num, opt, requireUser, str } from "@/lib/auth";
import { toInstant } from "@/lib/time";
import type { Level, Modality, Position } from "@/lib/types";

async function managesTeam(teamId: string, userId: string) {
  const t = await one("teams", { id: teamId });
  if (t?.captain_id === userId) return true;
  const m = await one("team_members", { team_id: teamId, player_id: userId });
  return m?.status === "activo" && m.role !== "jugador";
}

/** El capitán publica "Me falta uno". */
export async function createRequest(form: FormData) {
  const user = await requireUser("/buscar/nuevo");
  const team_id = str(form, "team_id");
  if (!(await managesTeam(team_id, user.id))) redirect("/buscar/nuevo?error=equipo");
  const date = str(form, "date"), time = str(form, "time");
  if (!date || !time) redirect("/buscar/nuevo?error=fecha");
  const { data, error } = await insert("player_requests", {
    team_id, created_by: user.id, position: (opt(form, "position") as Position | null), needed: Math.max(1, num(form, "needed") ?? 1),
    starts_at: toInstant(date, time), field_id: opt(form, "field_id"), venue_text: opt(form, "venue_text"), zone: opt(form, "zone"),
    level: (opt(form, "level") as Level | null), modality: (str(form, "modality") || "f5") as Modality, notes: opt(form, "notes"), status: "abierto",
  });
  if (error || !data) redirect(`/buscar/nuevo?error=${encodeURIComponent(error ?? "No se pudo publicar")}`);
  revalidatePath("/buscar");
  redirect(`/buscar/avisos/${data.id}`);
}

export async function applyToRequest(form: FormData) {
  const id = str(form, "request_id");
  const user = await requireUser(`/buscar/avisos/${id}`);
  const r = await one("player_requests", { id });
  if (!r || r.status !== "abierto") return;
  if (!(await one("player_request_applications", { request_id: id, player_id: user.id })))
    await insert("player_request_applications", { request_id: id, player_id: user.id, message: opt(form, "message"), status: "pendiente" });
  revalidatePath(`/buscar/avisos/${id}`);
}

export async function withdrawApplication(form: FormData) {
  const user = await requireUser();
  const id = str(form, "request_id");
  await remove("player_request_applications", { request_id: id, player_id: user.id });
  revalidatePath(`/buscar/avisos/${id}`);
}

/** El capitán acepta o rechaza. Al completar el cupo, el aviso queda "cubierto". */
export async function respondApplication(form: FormData) {
  const user = await requireUser();
  const id = str(form, "request_id");
  const r = await one("player_requests", { id });
  if (!r || !(await managesTeam(r.team_id, user.id))) return;
  const accept = str(form, "accept") === "1";
  await update("player_request_applications", { request_id: id, player_id: str(form, "player_id") }, { status: accept ? "aceptada" : "rechazada" });
  if (accept) {
    const accepted = (await list("player_request_applications", { request_id: id, status: "aceptada" })).length;
    if (accepted >= r.needed) await update("player_requests", { id }, { status: "cubierto" });
  }
  revalidatePath(`/buscar/avisos/${id}`);
  revalidatePath("/buscar");
}

export async function closeRequest(form: FormData) {
  const user = await requireUser();
  const id = str(form, "request_id");
  const r = await one("player_requests", { id });
  if (!r || !(await managesTeam(r.team_id, user.id))) return;
  await update("player_requests", { id }, { status: "cerrado" });
  revalidatePath("/buscar");
  redirect("/buscar");
}

/** El jugador publica "Busco equipo". */
export async function createTeamSearch(form: FormData) {
  const user = await requireUser("/buscar?tab=equipo");
  await insert("team_search_posts", {
    player_id: user.id, position: (opt(form, "position") as Position | null) ?? user.position, zone: opt(form, "zone") ?? user.zone,
    level: user.level, modality: (opt(form, "modality") as Modality | null), days: form.getAll("days").map(Number), notes: opt(form, "notes"), status: "abierto",
  });
  revalidatePath("/buscar");
  redirect("/buscar?tab=equipo&publicado=1");
}

export async function closeTeamSearch(form: FormData) {
  const user = await requireUser();
  const post = await one("team_search_posts", { id: str(form, "id") });
  if (!post || (post.player_id !== user.id && !user.is_admin)) return;
  await update("team_search_posts", { id: post.id }, { status: "cerrado" });
  revalidatePath("/buscar");
}
