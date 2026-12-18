"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { insert, isDemo, list, one, remove, rpc, update } from "@/lib/db";
import { num, opt, requireUser, str } from "@/lib/auth";
import { toInstant } from "@/lib/time";
import type { Match, Modality } from "@/lib/types";

async function isManager(teamId: string | null, userId: string) {
  if (!teamId) return false;
  const team = await one("teams", { id: teamId });
  if (team?.captain_id === userId) return true;
  const m = await one("team_members", { team_id: teamId, player_id: userId });
  return m?.status === "activo" && m.role !== "jugador";
}

async function canManage(m: Match, userId: string) {
  if (await isManager(m.home_team_id, userId)) return "home";
  if (await isManager(m.away_team_id, userId)) return "away";
  if (m.tournament_id && (await one("tournaments", { id: m.tournament_id }))?.organizer_id === userId) return "organizer";
  if ((await one("profiles", { id: userId }))?.is_admin) return "organizer";
  return null;
}

/** Desafío directo a un equipo, o "Busco rival": abierto para que se postulen y elegir con quién jugar. */
export async function createChallenge(form: FormData) {
  const user = await requireUser("/partidos/nuevo");
  const home = await one("teams", { id: str(form, "home_team_id") });
  if (!home || !(await isManager(home.id, user.id))) redirect("/partidos/nuevo?error=equipo");
  const awayId = opt(form, "away_team_id");
  const msg = opt(form, "message");
  const date = str(form, "date"), time = str(form, "time");
  if (!date || !time) redirect("/partidos/nuevo?error=fecha");
  const starts_at = toInstant(date, time);
  if (starts_at < new Date().toISOString()) redirect("/partidos/nuevo?error=pasado");
  const { data, error } = await insert("matches", {
    kind: "amistoso", status: awayId ? "propuesto" : "abierto", home_team_id: home.id, away_team_id: awayId,
    starts_at, modality: (str(form, "modality") || home.modality) as Modality,
    field_id: opt(form, "field_id"), venue_text: opt(form, "venue_text"), created_by: user.id, notes: awayId ? null : msg,
    tournament_id: null, round: null, group_name: null, home_score: null, away_score: null,
  });
  if (error || !data) redirect(`/partidos/nuevo?error=${encodeURIComponent(error ?? "No se pudo crear")}`);
  if (msg && awayId) await insert("match_messages", { match_id: data.id, author_id: user.id, body: msg, proposed_starts_at: null });
  revalidatePath("/partidos");
  redirect(`/partidos/${data.id}?nuevo=1`);
}

/** Aceptar o rechazar un desafío recibido, o cancelar un partido propio. */
export async function respondChallenge(form: FormData) {
  const user = await requireUser();
  const m = await one("matches", { id: str(form, "match_id") });
  if (!m) return;
  const action = str(form, "action");
  if (m.status === "propuesto" && (await isManager(m.away_team_id, user.id))) {
    await update("matches", { id: m.id }, { status: action === "aceptar" ? "confirmado" : "rechazado" });
  } else if (action === "cancelar" && (await canManage(m, user.id))) {
    await update("matches", { id: m.id }, { status: "cancelado" });
  }
  revalidatePath(`/partidos/${m.id}`);
  revalidatePath("/partidos");
}

// ------------------------------------------------------------------ Busco rival

/** Un capitán postula a su equipo para jugar contra el que publicó "Busco rival". */
export async function applyRival(form: FormData) {
  const id = str(form, "match_id");
  const user = await requireUser(`/partidos/${id}`);
  const m = await one("matches", { id });
  const teamId = str(form, "team_id");
  if (!m) return;
  if (!(await isManager(teamId, user.id))) redirect(`/partidos/${id}?error=equipo`);
  const { error } = await insert("match_applications", { match_id: id, team_id: teamId, created_by: user.id, message: opt(form, "message"), status: "pendiente" });
  revalidatePath(`/partidos/${id}`);
  revalidatePath("/partidos");
  redirect(`/partidos/${id}?${error ? `error=${encodeURIComponent(error)}` : "postulado=1"}`);
}

export async function withdrawRival(form: FormData) {
  const user = await requireUser();
  const id = str(form, "match_id"), teamId = str(form, "team_id");
  if (!(await isManager(teamId, user.id))) return;
  await remove("match_applications", { match_id: id, team_id: teamId, status: "pendiente" });
  revalidatePath(`/partidos/${id}`);
}

/** El que publicó elige rival: el partido queda confirmado y el resto de los postulados, avisados. */
export async function chooseRival(form: FormData) {
  const user = await requireUser();
  const id = str(form, "match_id"), teamId = str(form, "team_id");
  const m = await one("matches", { id });
  if (!m || !(await isManager(m.home_team_id, user.id))) return;
  let error: string | null = null;
  if (isDemo) {
    const app = await one("match_applications", { match_id: id, team_id: teamId, status: "pendiente" });
    if (m.status !== "abierto" || m.away_team_id || !app) error = "Este partido ya tiene rival";
    else {
      await update("matches", { id }, { away_team_id: teamId, status: "confirmado" });
      await update("match_applications", { match_id: id, team_id: teamId }, { status: "aceptada" });
      await update("match_applications", { match_id: id, status: "pendiente" }, { status: "rechazada" });
    }
  } else {
    error = (await rpc("choose_rival", { p_match: id, p_team: teamId })).error;
  }
  revalidatePath(`/partidos/${id}`);
  revalidatePath("/partidos");
  redirect(`/partidos/${id}?${error ? `error=${encodeURIComponent(error)}` : "rival=1"}`);
}

export async function rejectRival(form: FormData) {
  const user = await requireUser();
  const id = str(form, "match_id");
  const m = await one("matches", { id });
  if (!m || !(await isManager(m.home_team_id, user.id))) return;
  await update("match_applications", { match_id: id, team_id: str(form, "team_id"), status: "pendiente" }, { status: "rechazada" });
  revalidatePath(`/partidos/${id}`);
}

/** Mensaje en el chat del desafío, opcionalmente con otro horario. */
export async function sendMatchMessage(form: FormData) {
  const user = await requireUser();
  const m = await one("matches", { id: str(form, "match_id") });
  if (!m || !(await canManage(m, user.id))) return;
  const date = str(form, "date"), time = str(form, "time");
  const proposed = date && time ? toInstant(date, time) : null;
  const body = str(form, "body") || (proposed ? "Propongo otro horario" : "");
  if (!body) return;
  await insert("match_messages", { match_id: m.id, author_id: user.id, body, proposed_starts_at: proposed });
  revalidatePath(`/partidos/${m.id}`);
}

/** Aceptar la contrapropuesta: cambia el horario y confirma. Solo la puede aceptar el otro equipo. */
export async function acceptProposal(form: FormData) {
  const user = await requireUser();
  const msg = (await list("match_messages", { id: str(form, "message_id") }))[0];
  const m = msg ? await one("matches", { id: msg.match_id }) : null;
  if (!msg?.proposed_starts_at || !m) return;
  const side = await canManage(m, user.id);
  const authorSide = (await isManager(m.home_team_id, msg.author_id)) ? "home" : "away";
  if (!side || side === authorSide) return;
  await update("matches", { id: m.id }, { starts_at: msg.proposed_starts_at, status: m.away_team_id ? "confirmado" : m.status });
  await insert("match_messages", { match_id: m.id, author_id: user.id, body: "✔ Horario aceptado", proposed_starts_at: null });
  revalidatePath(`/partidos/${m.id}`);
}

/** Cargar resultado, presentes, goles, asistencias y tarjetas. */
export async function saveResult(form: FormData) {
  const user = await requireUser();
  const m = await one("matches", { id: str(form, "match_id") });
  if (!m || !m.away_team_id || !(await canManage(m, user.id))) return;
  const home_score = num(form, "home_score"), away_score = num(form, "away_score");
  if (home_score == null || away_score == null || home_score < 0 || away_score < 0) redirect(`/partidos/${m.id}?error=resultado`);

  // Se reemplaza lo cargado antes
  await Promise.all([remove("match_players", { match_id: m.id }), remove("match_goals", { match_id: m.id }), remove("match_cards", { match_id: m.id })]);
  const teams = [m.home_team_id, m.away_team_id];
  const roster = await list("team_members", { team_id: teams, status: "activo" });
  for (const r of roster) {
    if (form.get(`present_${r.player_id}`) !== "on") continue;
    await insert("match_players", { match_id: m.id, team_id: r.team_id, player_id: r.player_id });
    for (let i = 0; i < (num(form, `goals_${r.player_id}`) ?? 0); i++)
      await insert("match_goals", { match_id: m.id, team_id: r.team_id, player_id: r.player_id, assist_player_id: null, minute: null, own_goal: false });
    for (let i = 0; i < (num(form, `assists_${r.player_id}`) ?? 0); i++) {
      // la asistencia se asocia a un gol del mismo equipo sin asistencia, si hay
      const goal = (await list("match_goals", { match_id: m.id, team_id: r.team_id })).find((g) => !g.assist_player_id && g.player_id !== r.player_id);
      if (goal) await update("match_goals", { id: goal.id }, { assist_player_id: r.player_id });
    }
    const card = str(form, `card_${r.player_id}`);
    if (card === "amarilla" || card === "roja") {
      await insert("match_cards", { match_id: m.id, team_id: r.team_id, player_id: r.player_id, color: card, minute: null });
      if (card === "roja" && m.tournament_id) {
        await insert("sanctions", { tournament_id: m.tournament_id, team_id: r.team_id, player_id: r.player_id, matches_suspended: 1, reason: "Tarjeta roja" });
      }
    }
  }
  await update("matches", { id: m.id }, { home_score: home_score!, away_score: away_score!, status: "jugado" });
  revalidatePath("/", "layout");
  redirect(`/partidos/${m.id}?resultado=1`);
}

export async function rateFairPlay(form: FormData) {
  const user = await requireUser();
  const m = await one("matches", { id: str(form, "match_id") });
  if (!m || m.status !== "jugado" || !m.away_team_id) return;
  const side = await canManage(m, user.id);
  if (side !== "home" && side !== "away") return;
  const rater = side === "home" ? m.home_team_id : m.away_team_id;
  const rated = side === "home" ? m.away_team_id : m.home_team_id;
  const score = Math.min(5, Math.max(1, num(form, "score") ?? 3));
  await insert("fair_play_ratings", { match_id: m.id, rater_team_id: rater, rated_team_id: rated, score, comment: opt(form, "comment") });
  revalidatePath(`/partidos/${m.id}`);
}
