import "server-only";
import { connection } from "next/server";
import { list, one, occupancy } from "./db";
import { addDays, localDate, localTime, toInstant, weekday } from "./time";
import type { Complex, Field, Match, Profile, Team, Tournament } from "./types";

const byId = <T extends { id: string }>(rows: T[]) => new Map(rows.map((r) => [r.id, r]));

// ------------------------------------------------------------------ Partidos
export interface MatchView {
  match: Match;
  home: Team;
  away: Team | null;
  field: Field | null;
  complex: Complex | null;
  tournament: Tournament | null;
}

export async function matchViews(matches: Match[]): Promise<MatchView[]> {
  const [teams, fields, complexes, tournaments] = await Promise.all([list("teams"), list("fields"), list("complexes"), list("tournaments")]);
  const T = byId(teams), F = byId(fields), C = byId(complexes), TO = byId(tournaments);
  return matches.map((m) => {
    const field = m.field_id ? F.get(m.field_id) ?? null : null;
    return {
      match: m,
      home: T.get(m.home_team_id)!,
      away: m.away_team_id ? T.get(m.away_team_id) ?? null : null,
      field,
      complex: field ? C.get(field.complex_id) ?? null : null,
      tournament: m.tournament_id ? TO.get(m.tournament_id) ?? null : null,
    };
  }).filter((v) => v.home);
}

export async function upcomingMatches(opts: { teamIds?: string[]; limit?: number; includeOpen?: boolean } = {}) {
  await connection();
  const now = new Date().toISOString();
  const statuses: Match["status"][] = opts.includeOpen ? ["confirmado", "propuesto", "abierto"] : ["confirmado"];
  let rows = (await list("matches", { status: statuses })).filter((m) => m.starts_at >= now);
  if (opts.teamIds) rows = rows.filter((m) => opts.teamIds!.includes(m.home_team_id) || (m.away_team_id && opts.teamIds!.includes(m.away_team_id)));
  rows.sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  return matchViews(rows.slice(0, opts.limit ?? 50));
}

export async function recentResults(opts: { teamIds?: string[]; limit?: number } = {}) {
  let rows = await list("matches", { status: "jugado" });
  if (opts.teamIds) rows = rows.filter((m) => opts.teamIds!.includes(m.home_team_id) || (m.away_team_id && opts.teamIds!.includes(m.away_team_id)));
  rows.sort((a, b) => b.starts_at.localeCompare(a.starts_at));
  return matchViews(rows.slice(0, opts.limit ?? 20));
}

// ------------------------------------------------------------------ Equipos
export interface TeamRecord { played: number; won: number; drawn: number; lost: number; gf: number; ga: number }

export function teamRecord(teamId: string, matches: Match[]): TeamRecord {
  const r: TeamRecord = { played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0 };
  for (const m of matches) {
    if (m.status !== "jugado" || m.home_score == null || m.away_score == null) continue;
    const home = m.home_team_id === teamId;
    if (!home && m.away_team_id !== teamId) continue;
    const gf = home ? m.home_score : m.away_score, ga = home ? m.away_score : m.home_score;
    r.played++; r.gf += gf; r.ga += ga;
    if (gf > ga) r.won++; else if (gf === ga) r.drawn++; else r.lost++;
  }
  return r;
}

export async function teamDetail(slug: string) {
  const team = await one("teams", { slug });
  if (!team) return null;
  const [members, profiles, home, away] = await Promise.all([
    list("team_members", { team_id: team.id }),
    list("profiles"),
    list("matches", { home_team_id: team.id }),
    list("matches", { away_team_id: team.id }),
  ]);
  const P = byId(profiles);
  const all = [...home, ...away];
  const roster = members.map((m) => ({ ...m, profile: P.get(m.player_id)! })).filter((m) => m.profile)
    .sort((a, b) => (a.role === "capitan" ? -1 : b.role === "capitan" ? 1 : (a.shirt_number ?? 99) - (b.shirt_number ?? 99)));
  const goals = await list("match_goals", { team_id: team.id });
  const scorers = countBy(goals.filter((g) => g.player_id && !g.own_goal).map((g) => g.player_id!))
    .map(([id, n]) => ({ profile: P.get(id)!, goals: n })).filter((s) => s.profile).slice(0, 5);
  return {
    team,
    roster,
    record: teamRecord(team.id, all),
    upcoming: await matchViews(all.filter((m) => ["confirmado", "propuesto", "abierto"].includes(m.status) && m.starts_at >= new Date().toISOString()).sort((a, b) => a.starts_at.localeCompare(b.starts_at))),
    history: await matchViews(all.filter((m) => m.status === "jugado").sort((a, b) => b.starts_at.localeCompare(a.starts_at))),
    scorers,
  };
}

function countBy(keys: string[]): [string, number][] {
  const m = new Map<string, number>();
  keys.forEach((k) => m.set(k, (m.get(k) ?? 0) + 1));
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

export async function teamsOfPlayer(playerId: string, statuses: ("activo" | "invitado" | "solicitado")[] = ["activo"]) {
  const memberships = await list("team_members", { player_id: playerId, status: statuses });
  if (!memberships.length) return [];
  const teams = byId(await list("teams", { id: memberships.map((m) => m.team_id) }));
  return memberships.map((m) => ({ ...m, team: teams.get(m.team_id)! })).filter((m) => m.team);
}

/** Equipos que el usuario puede administrar (capitán o delegado). */
// ------------------------------------------------------------------ Busco rival
/** Partidos que buscan rival (futuros), con la cantidad de equipos postulados. */
export async function rivalPosts(opts: { limit?: number } = {}) {
  await connection();
  const now = new Date().toISOString();
  const [open, apps] = await Promise.all([list("matches", { status: "abierto" }), list("match_applications", { status: "pendiente" })]);
  const rows = open.filter((m) => !m.away_team_id && m.starts_at >= now).sort((a, b) => a.starts_at.localeCompare(b.starts_at)).slice(0, opts.limit ?? 60);
  return (await matchViews(rows)).map((v) => ({ v, applications: apps.filter((a) => a.match_id === v.match.id).length }));
}

export async function managedTeams(userId: string) {
  return (await teamsOfPlayer(userId)).filter((m) => m.role !== "jugador" || m.team.captain_id === userId).map((m) => m.team);
}

// ------------------------------------------------------------------ Jugadores
export async function playerStats(playerId: string) {
  const [appearances, goals, assists] = await Promise.all([
    list("match_players", { player_id: playerId }),
    list("match_goals", { player_id: playerId }),
    list("match_goals", { assist_player_id: playerId }),
  ]);
  const played = appearances.length
    ? (await list("matches", { id: appearances.map((a) => a.match_id), status: "jugado" })).length : 0;
  return { played, goals: goals.filter((g) => !g.own_goal).length, assists: assists.length };
}

// ------------------------------------------------------------------ Canchas y turnos
export function priceFor(field: Field, date: string, hour: string): number {
  const weekend = [0, 6].includes(weekday(date));
  const night = hour >= field.night_from.slice(0, 5) || hour < "06:00";
  if (weekend && field.price_weekend) return field.price_weekend;
  if (night && field.price_night) return field.price_night;
  return field.price_per_hour;
}

/** Horas de apertura de un complejo para una fecha. Si cierra a las 01:00, los turnos de 00:00 pertenecen al día siguiente. */
export function openingHours(complex: Complex): string[] {
  const open = Number(complex.opens_at.slice(0, 2));
  let close = Number(complex.closes_at.slice(0, 2));
  if (close <= open) close += 24;
  return Array.from({ length: close - open }, (_, i) => `${String((open + i) % 24).padStart(2, "0")}:00`);
}

export type SlotState = "libre" | "reservado" | "bloqueado" | "pasado";
export interface Slot { hour: string; starts_at: string; ends_at: string; state: SlotState; price: number }

export async function slotGrid(complex: Complex, fields: Field[], date: string) {
  const hours = openingHours(complex);
  const open = Number(complex.opens_at.slice(0, 2));
  const slotStart = (h: string) => toInstant(Number(h.slice(0, 2)) < open ? addDays(date, 1) : date, h);
  const from = slotStart(hours[0]);
  const to = new Date(new Date(slotStart(hours[hours.length - 1])).getTime() + 3600_000).toISOString();
  const taken = await occupancy(fields.map((f) => f.id), from, to);
  const now = new Date().toISOString();
  return fields.map((field) => ({
    field,
    slots: hours.map((hour): Slot => {
      const starts_at = slotStart(hour);
      const ends_at = new Date(new Date(starts_at).getTime() + 3600_000).toISOString();
      const hit = taken.find((t) => t.field_id === field.id && new Date(t.starts_at) < new Date(ends_at) && new Date(starts_at) < new Date(t.ends_at));
      return {
        hour, starts_at, ends_at,
        state: starts_at < now ? "pasado" : hit ? hit.state : "libre",
        price: priceFor(field, localDate(starts_at), hour),
      };
    }),
  }));
}

export async function complexCards() {
  const [complexes, fields] = await Promise.all([list("complexes"), list("fields", { is_active: true })]);
  return complexes.map((c) => {
    const fs = fields.filter((f) => f.complex_id === c.id);
    return { complex: c, fields: fs, minPrice: fs.length ? Math.min(...fs.map((f) => f.price_per_hour)) : null };
  }).sort((a, b) => Number(b.complex.is_featured) - Number(a.complex.is_featured));
}

// ------------------------------------------------------------------ Torneos
export interface StandingRow extends TeamRecord { team: Team; points: number; diff: number }

export async function tournamentTable(t: Tournament) {
  const [matches, entries, teams, goals, cards, profiles, sanctions] = await Promise.all([
    list("matches", { tournament_id: t.id }),
    list("tournament_teams", { tournament_id: t.id, status: "aceptado" }),
    list("teams"),
    list("match_goals"),
    list("match_cards"),
    list("profiles"),
    list("sanctions", { tournament_id: t.id }),
  ]);
  const T = byId(teams), P = byId(profiles);
  const ids = new Set(matches.map((m) => m.id));
  const standings: StandingRow[] = entries.map((e) => {
    const r = teamRecord(e.team_id, matches);
    return { ...r, team: T.get(e.team_id)!, points: r.won * t.points_win + r.drawn * t.points_draw, diff: r.gf - r.ga };
  }).filter((r) => r.team).sort((a, b) => b.points - a.points || b.diff - a.diff || b.gf - a.gf || a.team.name.localeCompare(b.team.name));

  const scorers = countBy(goals.filter((g) => ids.has(g.match_id) && g.player_id && !g.own_goal).map((g) => g.player_id!))
    .map(([id, goals]) => {
      const g = goalsTeam(id);
      return { profile: P.get(id)!, team: g, goals };
    }).filter((s) => s.profile).slice(0, 10);
  function goalsTeam(pid: string) {
    const goal = goals.find((x) => x.player_id === pid && ids.has(x.match_id));
    return goal ? T.get(goal.team_id) ?? null : null;
  }
  const defense = standings.filter((s) => s.played > 0).sort((a, b) => a.ga / a.played - b.ga / b.played).slice(0, 5);
  const tCards = cards.filter((c) => ids.has(c.match_id)).map((c) => ({ ...c, profile: P.get(c.player_id), team: T.get(c.team_id) }));
  const rounds = [...new Set(matches.map((m) => m.round ?? 0))].sort((a, b) => a - b)
    .map((r) => ({ round: r, matches: matches.filter((m) => (m.round ?? 0) === r).sort((a, b) => a.starts_at.localeCompare(b.starts_at)) }));
  return { standings, scorers, defense, cards: tCards, rounds, sanctions, teams: T };
}

export async function tournamentCards() {
  const [tournaments, entries, complexes] = await Promise.all([list("tournaments"), list("tournament_teams", { status: ["aceptado", "pendiente"] }), list("complexes")]);
  const C = byId(complexes);
  return tournaments.map((t) => ({
    tournament: t,
    teams: entries.filter((e) => e.tournament_id === t.id && e.status === "aceptado").length,
    complex: t.complex_id ? C.get(t.complex_id) ?? null : null,
  })).sort((a, b) => a.tournament.starts_on.localeCompare(b.tournament.starts_on));
}

// ------------------------------------------------------------------ Me falta uno
export async function openRequests() {
  const [requests, teams, fields, complexes, apps] = await Promise.all([
    list("player_requests", { status: "abierto" }), list("teams"), list("fields"), list("complexes"), list("player_request_applications"),
  ]);
  const T = byId(teams), F = byId(fields), C = byId(complexes);
  const now = new Date().toISOString();
  return requests.filter((r) => r.starts_at >= now).sort((a, b) => a.starts_at.localeCompare(b.starts_at)).map((r) => {
    const field = r.field_id ? F.get(r.field_id) ?? null : null;
    return {
      request: r, team: T.get(r.team_id)!, field, complex: field ? C.get(field.complex_id) ?? null : null,
      applicants: apps.filter((a) => a.request_id === r.id).length,
    };
  });
}

export function hoursBetween(a: string, b: string) {
  return (new Date(b).getTime() - new Date(a).getTime()) / 3600_000;
}

/** Partidos del usuario sin cancha reservada, para vincular a la reserva. */
export async function linkableMatches(userId: string) {
  const memberships = await list("team_members", { player_id: userId, status: "activo" });
  const managed = memberships.filter((m) => m.role !== "jugador").map((m) => m.team_id);
  if (!managed.length) return [];
  const [home, away, bookings] = await Promise.all([
    list("matches", { home_team_id: managed, status: ["confirmado", "propuesto", "abierto"] }),
    list("matches", { away_team_id: managed, status: ["confirmado", "propuesto"] }),
    list("bookings", { user_id: userId }),
  ]);
  const booked = new Set(bookings.filter((b) => b.match_id && b.status !== "cancelada" && b.status !== "rechazada").map((b) => b.match_id));
  const now = new Date().toISOString();
  return [...home, ...away].filter((m) => m.starts_at > now && !booked.has(m.id));
}

export const profileMap = async () => byId(await list("profiles")) as Map<string, Profile>;
export { byId, localTime };
