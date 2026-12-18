"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { insert, isDemo, one, remove, rpc, teamIdByInviteCode, update } from "@/lib/db";
import { opt, requireUser, str } from "@/lib/auth";
import { slugify } from "@/lib/labels";
import type { FormState } from "@/components/form";
import type { Category, MemberRole, Modality, Team } from "@/lib/types";

/** Capitán del equipo o delegado activo. La base lo vuelve a verificar con RLS. */
async function assertManager(teamId: string, userId: string) {
  const team = await one("teams", { id: teamId });
  if (!team) throw new Error("Equipo inexistente");
  if (team.captain_id === userId) return team;
  const m = await one("team_members", { team_id: teamId, player_id: userId });
  if (m?.status === "activo" && (m.role === "capitan" || m.role === "delegado")) return team;
  throw new Error("Solo el capitán o un delegado puede hacer esto");
}

function teamFields(form: FormData) {
  return {
    name: str(form, "name"),
    neighborhood: opt(form, "neighborhood"),
    category: (str(form, "category") || "libre") as Category,
    modality: (str(form, "modality") || "f5") as Modality,
    color_primary: str(form, "color_primary") || "#121212",
    color_secondary: str(form, "color_secondary") || "#D4A63A",
    description: opt(form, "description"),
    ...(str(form, "crest_url") ? { crest_url: str(form, "crest_url") } : {}),
  } satisfies Partial<Team>;
}

export async function createTeam(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("/equipos/nuevo");
  const data = teamFields(form);
  if (data.name.length < 3) return { error: "El nombre tiene que tener al menos 3 letras." };
  const { data: team, error } = await insert("teams", {
    ...data, slug: slugify(data.name), captain_id: user.id,
    invite_code: crypto.randomUUID().replace(/-/g, "").slice(0, 12),
  });
  if (error || !team) return { error: error ?? "No se pudo crear el equipo." };
  revalidatePath("/equipos");
  redirect(`/equipos/${team.slug}?creado=1`);
}

export async function updateTeam(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const team = await assertManager(str(form, "team_id"), user.id);
  const data = teamFields(form);
  if (data.name.length < 3) return { error: "El nombre tiene que tener al menos 3 letras." };
  const { error } = await update("teams", { id: team.id }, data);
  if (error) return { error };
  revalidatePath(`/equipos/${team.slug}`);
  return { ok: "Equipo actualizado." };
}

export async function invitePlayer(form: FormData) {
  const user = await requireUser();
  const team = await assertManager(str(form, "team_id"), user.id);
  const player_id = str(form, "player_id");
  const existing = await one("team_members", { team_id: team.id, player_id });
  if (existing?.status === "solicitado") await update("team_members", { team_id: team.id, player_id }, { status: "activo" });
  else if (!existing) await insert("team_members", { team_id: team.id, player_id, role: "jugador", status: "invitado", shirt_number: null });
  revalidatePath(`/equipos/${team.slug}`);
}

export async function requestJoin(form: FormData) {
  const team = await one("teams", { id: str(form, "team_id") });
  if (!team) return;
  const user = await requireUser(`/equipos/${team.slug}`);
  const existing = await one("team_members", { team_id: team.id, player_id: user.id });
  if (existing?.status === "invitado") await update("team_members", { team_id: team.id, player_id: user.id }, { status: "activo" });
  else if (!existing) await insert("team_members", { team_id: team.id, player_id: user.id, role: "jugador", status: "solicitado", shirt_number: null });
  revalidatePath(`/equipos/${team.slug}`);
}

/** Unirse con el enlace de invitación: entra directo al plantel. */
export async function joinByCode(form: FormData) {
  const code = str(form, "code");
  const teamId = await teamIdByInviteCode(code);
  const team = teamId ? await one("teams", { id: teamId }) : null;
  if (!team) redirect("/equipos?error=codigo");
  const user = await requireUser(`/unirse/${code}`);
  if (isDemo) {
    const existing = await one("team_members", { team_id: team.id, player_id: user.id });
    if (!existing) await insert("team_members", { team_id: team.id, player_id: user.id, role: "jugador", status: "activo", shirt_number: null });
    else if (existing.status !== "activo") await update("team_members", { team_id: team.id, player_id: user.id }, { status: "activo" });
  } else {
    const { error } = await rpc("join_team_by_code", { p_code: code });
    if (error) redirect("/equipos?error=codigo");
  }
  revalidatePath(`/equipos/${team.slug}`);
  redirect(`/equipos/${team.slug}?unido=1`);
}

/** Aceptar/rechazar: el capitán responde solicitudes; el jugador responde invitaciones. */
export async function respondMembership(form: FormData) {
  const user = await requireUser();
  const team_id = str(form, "team_id"), player_id = str(form, "player_id"), accept = str(form, "accept") === "1";
  const m = await one("team_members", { team_id, player_id });
  if (!m) return;
  if (m.status === "invitado" && player_id !== user.id) throw new Error("Solo el jugador invitado puede responder");
  if (m.status === "solicitado") await assertManager(team_id, user.id);
  if (accept) await update("team_members", { team_id, player_id }, { status: "activo" });
  else await remove("team_members", { team_id, player_id });
  revalidatePath("/", "layout");
}

export async function removeMember(form: FormData) {
  const user = await requireUser();
  const team_id = str(form, "team_id"), player_id = str(form, "player_id");
  const team = await one("teams", { id: team_id });
  if (!team) return;
  if (player_id === team.captain_id) throw new Error("El capitán no puede salir del equipo; primero pasá la capitanía.");
  if (player_id !== user.id) await assertManager(team_id, user.id);
  await remove("team_members", { team_id, player_id });
  revalidatePath(`/equipos/${team.slug}`);
}

export async function setMemberRole(form: FormData) {
  const user = await requireUser();
  const team = await assertManager(str(form, "team_id"), user.id);
  const role = str(form, "role") as MemberRole;
  if (role === "capitan") throw new Error("Para pasar la capitanía usá la opción específica.");
  await update("team_members", { team_id: team.id, player_id: str(form, "player_id") }, { role, shirt_number: Number(str(form, "shirt_number")) || null });
  revalidatePath(`/equipos/${team.slug}`);
}
