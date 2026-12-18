"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { insert, list, one, remove, update } from "@/lib/db";
import { num, opt, requireUser, str } from "@/lib/auth";
import { groups, knockoutFirstRound, roundRobin, shuffle, type Pairing } from "@/lib/fixture";
import { slugify } from "@/lib/labels";
import { tournamentTable } from "@/lib/queries";
import { addDays, toInstant } from "@/lib/time";
import type { Category, Match, Modality, Tournament, TournamentFormat } from "@/lib/types";

async function assertOrganizer(id: string, userId: string) {
  const t = await one("tournaments", { id });
  const me = await one("profiles", { id: userId });
  if (!t || (t.organizer_id !== userId && !me?.is_admin)) throw new Error("Solo el organizador puede hacer esto");
  return t;
}

/** Crear torneo: administradores o dueños de complejos. */
export async function createTournament(form: FormData) {
  const user = await requireUser("/torneos/nuevo");
  const myComplexes = await list("complexes", { owner_id: user.id });
  if (!user.is_admin && !myComplexes.length) redirect("/torneos/nuevo?error=permiso");
  const name = str(form, "name");
  if (name.length < 3 || !str(form, "starts_on")) redirect("/torneos/nuevo?error=datos");
  const { data, error } = await insert("tournaments", {
    name, slug: `${slugify(name)}-${Date.now().toString(36).slice(-4)}`, organizer_id: user.id, complex_id: opt(form, "complex_id"),
    modality: str(form, "modality") as Modality, category: str(form, "category") as Category, format: str(form, "format") as TournamentFormat,
    max_teams: Math.min(64, Math.max(2, num(form, "max_teams") ?? 8)), entry_fee: num(form, "entry_fee") ?? 0,
    starts_on: str(form, "starts_on"), ends_on: opt(form, "ends_on"), rules: opt(form, "rules"), status: "inscripcion", points_win: 3, points_draw: 1,
  });
  if (error || !data) redirect(`/torneos/nuevo?error=${encodeURIComponent(error ?? "No se pudo crear")}`);
  redirect(`/torneos/${data.slug}?creado=1`);
}

export async function enrollTeam(form: FormData) {
  const t = await one("tournaments", { id: str(form, "tournament_id") });
  if (!t) return;
  const user = await requireUser(`/torneos/${t.slug}`);
  const team = await one("teams", { id: str(form, "team_id") });
  const m = team ? await one("team_members", { team_id: team.id, player_id: user.id }) : null;
  if (!team || !(team.captain_id === user.id || (m?.status === "activo" && m.role !== "jugador"))) return;
  if (t.status !== "inscripcion") return;
  const accepted = (await list("tournament_teams", { tournament_id: t.id, status: "aceptado" })).length;
  if (accepted >= t.max_teams) redirect(`/torneos/${t.slug}?error=cupo`);
  if (!(await one("tournament_teams", { tournament_id: t.id, team_id: team.id })))
    await insert("tournament_teams", { tournament_id: t.id, team_id: team.id, status: "pendiente", group_name: null, paid: false });
  revalidatePath(`/torneos/${t.slug}`);
  redirect(`/torneos/${t.slug}?inscripto=1`);
}

export async function manageEntry(form: FormData) {
  const user = await requireUser();
  const t = await assertOrganizer(str(form, "tournament_id"), user.id);
  const team_id = str(form, "team_id"), action = str(form, "action");
  const filter = { tournament_id: t.id, team_id };
  if (action === "aceptar") await update("tournament_teams", filter, { status: "aceptado" });
  if (action === "rechazar") await update("tournament_teams", filter, { status: "rechazado" });
  if (action === "pago") {
    const e = await one("tournament_teams", filter);
    if (e) await update("tournament_teams", filter, { paid: !e.paid });
  }
  revalidatePath(`/torneos/${t.slug}`);
}

/** Fecha de cada ronda: una por semana, a partir del inicio. Horarios escalonados y canchas de la sede rotando. */
async function scheduleAndInsert(t: Tournament, pairings: Pairing[], firstRoundDate: string) {
  const fields = t.complex_id ? (await list("fields", { complex_id: t.complex_id, is_active: true })).filter((f) => f.modality === t.modality) : [];
  const byRound = new Map<number, Pairing[]>();
  pairings.forEach((p) => byRound.set(p.round, [...(byRound.get(p.round) ?? []), p]));
  for (const [round, ps] of byRound) {
    const date = addDays(firstRoundDate, (round - 1) * 7);
    for (const [i, p] of ps.entries()) {
      const slot = fields.length ? Math.floor(i / fields.length) : i;
      const hour = 20 + (slot % 5);
      await insert("matches", {
        kind: "torneo", status: "confirmado", home_team_id: p.home, away_team_id: p.away,
        starts_at: toInstant(date, `${String(hour).padStart(2, "0")}:00`), modality: t.modality,
        field_id: fields.length ? fields[i % fields.length].id : null, venue_text: null,
        tournament_id: t.id, round, group_name: p.group ?? null, home_score: null, away_score: null, created_by: t.organizer_id,
      } satisfies Partial<Match>);
    }
  }
}

/** Genera el fixture automáticamente según el formato y arranca el torneo. */
export async function generateFixture(form: FormData) {
  const user = await requireUser();
  const t = await assertOrganizer(str(form, "tournament_id"), user.id);
  const teams = shuffle((await list("tournament_teams", { tournament_id: t.id, status: "aceptado" })).map((e) => e.team_id));
  if (teams.length < 2) redirect(`/torneos/${t.slug}?error=pocos`);
  await remove("matches", { tournament_id: t.id }); // si se regenera antes de jugar
  let pairings: Pairing[] = [];
  if (t.format === "liga") pairings = roundRobin(teams);
  else if (t.format === "eliminacion") pairings = knockoutFirstRound(teams).pairings;
  else {
    for (const g of groups(teams)) {
      for (const team of g.teams) await update("tournament_teams", { tournament_id: t.id, team_id: team }, { group_name: g.name });
      pairings.push(...roundRobin(g.teams, g.name));
    }
  }
  await scheduleAndInsert(t, pairings, t.starts_on);
  await update("tournaments", { id: t.id }, { status: "en_curso" });
  revalidatePath("/", "layout");
  redirect(`/torneos/${t.slug}?fixture=1`);
}

/** Eliminación directa / playoffs: arma la siguiente ronda con los ganadores. */
export async function nextKnockoutRound(form: FormData) {
  const user = await requireUser();
  const t = await assertOrganizer(str(form, "tournament_id"), user.id);
  const matches = await list("matches", { tournament_id: t.id });
  const knockout = matches.filter((m) => !m.group_name);
  const back = `/torneos/${t.slug}`;
  let advancing: string[];
  let nextRound: number;

  if (t.format === "grupos_playoffs" && !knockout.length) {
    // Playoffs: pasan los 2 primeros de cada grupo, cruzados (1A vs 2B, 1B vs 2A…)
    if (matches.some((m) => m.status !== "jugado")) redirect(`${back}?error=pendientes`);
    const { standings } = await tournamentTable(t);
    const entries = await list("tournament_teams", { tournament_id: t.id, status: "aceptado" });
    const groupNames = [...new Set(entries.map((e) => e.group_name).filter(Boolean))].sort() as string[];
    const top = groupNames.map((g) => standings.filter((s) => entries.find((e) => e.team_id === s.team.id)?.group_name === g).slice(0, 2).map((s) => s.team.id));
    advancing = [];
    for (let i = 0; i < top.length; i += 2) {
      const a = top[i], b = top[i + 1] ?? top[0];
      advancing.push(a[0], b[1], b[0], a[1]);
    }
    nextRound = Math.max(...matches.map((m) => m.round ?? 0)) + 1;
  } else {
    const last = Math.max(...knockout.map((m) => m.round ?? 0));
    const lastMatches = knockout.filter((m) => m.round === last);
    if (lastMatches.some((m) => m.status !== "jugado")) redirect(`${back}?error=pendientes`);
    if (lastMatches.some((m) => m.home_score === m.away_score)) redirect(`${back}?error=empate`);
    const winners = lastMatches.map((m) => (m.home_score! > m.away_score! ? m.home_team_id : m.away_team_id!));
    // los que pasaron directo en la primera ronda se suman en la segunda
    const byes = last === 1 && t.format === "eliminacion"
      ? (await list("tournament_teams", { tournament_id: t.id, status: "aceptado" })).map((e) => e.team_id).filter((id) => !knockout.some((m) => m.home_team_id === id || m.away_team_id === id))
      : [];
    advancing = [...byes, ...winners];
    nextRound = last + 1;
    if (advancing.length === 1) {
      await update("tournaments", { id: t.id }, { status: "finalizado" });
      revalidatePath(back);
      redirect(`${back}?campeon=1`);
    }
  }
  const pairings: Pairing[] = [];
  for (let i = 0; i < advancing.length; i += 2) pairings.push({ round: nextRound, home: advancing[i], away: advancing[i + 1] });
  const lastDate = matches.reduce((d, m) => (m.starts_at > d ? m.starts_at : d), t.starts_on);
  await scheduleAndInsert(t, pairings, addDays(lastDate.slice(0, 10), 7));
  revalidatePath(back);
  redirect(back);
}

export async function finishTournament(form: FormData) {
  const user = await requireUser();
  const t = await assertOrganizer(str(form, "tournament_id"), user.id);
  await update("tournaments", { id: t.id }, { status: "finalizado" });
  revalidatePath(`/torneos/${t.slug}`);
}
