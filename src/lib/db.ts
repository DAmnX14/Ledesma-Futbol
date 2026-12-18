import "server-only";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { createClient, isDemo } from "./supabase/server";
import * as seed from "./seed/data";
import { resolveRelative } from "./time";
import type {
  Booking, Complex, FairPlayRating, Sanction, Field, FieldBlock, Match, MatchCard, MatchGoal, MatchPlayer, Notification, PlayerRequest,
  PlayerRequestApplication, MatchApplication, Profile, Team, TeamMember, TeamSearchPost, Tournament, TournamentTeam,
} from "./types";

/**
 * Capa de datos mínima sobre tablas planas.
 * - Con Supabase configurado: consulta PostgREST y aplica RLS con la sesión del usuario.
 * - Sin Supabase ("modo demo"): usa los datos de ejemplo en memoria, para ver la app andando sin configurar nada.
 * Las uniones (equipo de un partido, cancha de una reserva…) se arman en src/lib/queries.ts.
 */

export interface MatchMessage { id: string; match_id: string; author_id: string; body: string; proposed_starts_at: string | null; created_at: string }

export interface Tables {
  profiles: Profile;
  teams: Team;
  team_members: TeamMember;
  complexes: Complex;
  fields: Field;
  field_blocks: FieldBlock;
  bookings: Booking;
  tournaments: Tournament;
  tournament_teams: TournamentTeam;
  matches: Match;
  match_goals: MatchGoal;
  match_cards: MatchCard;
  match_players: MatchPlayer;
  match_messages: MatchMessage;
  match_applications: MatchApplication;
  player_requests: PlayerRequest;
  player_request_applications: PlayerRequestApplication;
  team_search_posts: TeamSearchPost;
  notifications: Notification;
  sanctions: Sanction;
  fair_play_ratings: FairPlayRating;
}
export type TableName = keyof Tables;
export type Filter<T> = { [K in keyof T]?: T[K] | T[K][] };
export type Result<T = null> = { data: T | null; error: string | null };

// Lectura de perfiles a través de la vista que oculta WhatsApp sin permiso
const READ_SOURCE: Partial<Record<TableName, string>> = { profiles: "public_profiles" };
// Columnas legibles cuando la tabla tiene columnas privadas (el código de invitación de los equipos)
const READ_COLUMNS: Partial<Record<TableName, string>> = {
  teams: "id,name,slug,crest_url,color_primary,color_secondary,neighborhood,category,modality,description,captain_id,created_at",
};

// ------------------------------------------------------------------ modo demo
type Store = { [K in TableName]: Tables[K][] };
const g = globalThis as unknown as { __lfStore?: Store; __lfStoreDay?: string };

function resolveDates<T extends object>(rows: T[]): T[] {
  return rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, typeof v === "string" ? resolveRelative(v) : v])) as T);
}

function demoStore(): Store {
  // se regenera cada día (fechas relativas) y si cambia la forma del store
  const day = `${new Date().toISOString().slice(0, 10)}:${Object.keys(seed).length}:v3`;
  if (!g.__lfStore || g.__lfStoreDay !== day) {
    g.__lfStoreDay = day;
    g.__lfStore = {
      profiles: structuredClone(seed.profiles),
      teams: structuredClone(seed.teams),
      team_members: structuredClone(seed.teamMembers),
      complexes: structuredClone(seed.complexes),
      fields: structuredClone(seed.fields),
      field_blocks: resolveDates(seed.fieldBlocks),
      bookings: resolveDates(seed.bookings).map((b) => ({ ...b, created_at: new Date().toISOString() })),
      tournaments: resolveDates(seed.tournaments),
      tournament_teams: structuredClone(seed.tournamentTeams),
      matches: resolveDates(seed.matches),
      match_goals: structuredClone(seed.matchGoals),
      match_cards: structuredClone(seed.matchCards),
      match_players: structuredClone(seed.matchPlayers),
      match_messages: [],
      match_applications: resolveDates(seed.matchApplications),
      sanctions: [],
      fair_play_ratings: [],
      player_requests: resolveDates(seed.playerRequests).map((r) => ({ ...r, created_at: new Date().toISOString() })),
      player_request_applications: structuredClone(seed.playerRequestApplications),
      team_search_posts: structuredClone(seed.teamSearchPosts),
      notifications: [
        { id: crypto.randomUUID(), user_id: seed.ids.profile(31), type: "reserva", title: "Nueva solicitud de reserva", body: "Cancha 1 · Fútbol 5 · Hoy 22:00 hs", link: "/panel/reservas", read_at: null, created_at: new Date().toISOString() },
        { id: crypto.randomUUID(), user_id: seed.ids.profile(2), type: "postulacion", title: "Kevo se postuló a tu aviso", body: "Atajo todos los jueves, cuenten conmigo.", link: "/buscar", read_at: null, created_at: new Date().toISOString() },
        { id: crypto.randomUUID(), user_id: seed.ids.profile(7), type: "desafio", title: "Esperando respuesta de Real Fraile", body: "Le mandaste un desafío", link: "/partidos", read_at: null, created_at: new Date().toISOString() },
      ],
    };
  }
  return g.__lfStore;
}

const matches = <T extends object>(row: T, filter?: Filter<T>) =>
  !filter || Object.entries(filter).every(([k, v]) => {
    const value = (row as Record<string, unknown>)[k];
    return Array.isArray(v) ? v.includes(value) : value === v;
  });

const overlaps = (a: { starts_at: string; ends_at: string }, b: { starts_at: string; ends_at: string }) =>
  new Date(a.starts_at) < new Date(b.ends_at) && new Date(b.starts_at) < new Date(a.ends_at);

/** Reglas que en Postgres resuelven constraints y triggers, replicadas para el modo demo. */
function demoConstraints<K extends TableName>(table: K, row: Tables[K], store: Store): string | null {
  if (table === "bookings") {
    const b = row as Booking;
    if (b.status === "pendiente" || b.status === "confirmada") {
      if (store.bookings.some((o) => o.id !== b.id && o.field_id === b.field_id && (o.status === "pendiente" || o.status === "confirmada") && overlaps(o, b)))
        return "Ese turno ya está reservado. Elegí otro horario.";
      if (store.field_blocks.some((o) => o.field_id === b.field_id && overlaps(o, b)))
        return "El turno está bloqueado por el complejo.";
    }
  }
  if (table === "match_applications") {
    const a = row as MatchApplication;
    const m = store.matches.find((x) => x.id === a.match_id);
    if (m?.home_team_id === a.team_id) return "No podés postularte a tu propio partido";
    // solo las altas llegan con estado "pendiente" (las respuestas lo cambian a aceptada/rechazada)
    if (a.status === "pendiente") {
      if (!m || m.status !== "abierto" || m.away_team_id || m.starts_at < new Date().toISOString()) return "Este partido ya no busca rival";
      if (store.match_applications.some((x) => x.match_id === a.match_id && x.team_id === a.team_id)) return "Tu equipo ya está postulado a este partido.";
    }
  }
  if (table === "teams" && store.teams.some((t) => t.slug === (row as Team).slug && t.id !== (row as Team).id))
    return "Ya existe un equipo con ese nombre.";
  if (table === "complexes" && store.complexes.some((c) => c.slug === (row as Complex).slug && c.id !== (row as Complex).id))
    return "Ya existe un complejo con ese nombre.";
  return null;
}

function demoAfterInsert<K extends TableName>(table: K, row: Tables[K], store: Store) {
  if (table === "teams") {
    const t = row as Team;
    store.team_members.push({ team_id: t.id, player_id: t.captain_id, role: "capitan", status: "activo", shirt_number: null });
  }
}

// ------------------------------------------------------------------ errores de Postgres → mensajes claros
function friendly(error: { code?: string; message: string }): string {
  if (error.code === "23P01") return error.message.includes("bloqueado") ? "El turno está bloqueado por el complejo." : "Ese turno ya está reservado. Elegí otro horario.";
  if (error.code === "23505") return error.message.includes("match_applications") ? "Tu equipo ya está postulado a este partido." : "Ese nombre ya está en uso.";
  if (error.code === "42501") return "No tenés permiso para hacer esto.";
  if (error.code === "23514") return error.message.startsWith("new row") ? "Revisá los datos: hay un valor inválido." : error.message; // las excepciones propias ya traen un mensaje claro
  return error.message;
}

// ------------------------------------------------------------------ API pública
export async function list<K extends TableName>(table: K, filter?: Filter<Tables[K]>): Promise<Tables[K][]> {
  await connection(); // datos siempre frescos: nunca se prerenderizan
  if (isDemo) return demoStore()[table].filter((r) => matches(r, filter)).map((r) => {
    const copy = { ...r } as Record<string, unknown>;
    if (table === "teams") delete copy.invite_code; // igual que en Postgres: columna privada
    return copy;
  }) as unknown as Tables[K][];
  const supabase = await createClient();
  let q = supabase.from(READ_SOURCE[table] ?? table).select(READ_COLUMNS[table] ?? "*");
  for (const [k, v] of Object.entries(filter ?? {})) q = Array.isArray(v) ? q.in(k, v) : v === null ? q.is(k, null) : q.eq(k, v);
  const { data, error } = await q;
  if (error) throw new Error(`${table}: ${error.message}`);
  return (data ?? []) as Tables[K][];
}

export async function one<K extends TableName>(table: K, filter: Filter<Tables[K]>): Promise<Tables[K] | null> {
  return (await list(table, filter))[0] ?? null;
}

export async function insert<K extends TableName>(table: K, row: Partial<Tables[K]>): Promise<Result<Tables[K]>> {
  if (isDemo) {
    const store = demoStore();
    const full = { id: crypto.randomUUID(), created_at: new Date().toISOString(), ...row } as Tables[K];
    const err = demoConstraints(table, full, store);
    if (err) return { data: null, error: err };
    (store[table] as Tables[K][]).push(full);
    demoAfterInsert(table, full, store);
    return { data: full, error: null };
  }
  const supabase = await createClient();
  const { data, error } = await supabase.from(table).insert(row as never).select(READ_COLUMNS[table] ?? "*").single();
  return error ? { data: null, error: friendly(error) } : { data: data as Tables[K], error: null };
}

export async function update<K extends TableName>(table: K, filter: Filter<Tables[K]>, patch: Partial<Tables[K]>): Promise<Result> {
  if (isDemo) {
    const store = demoStore();
    const rows = (store[table] as Tables[K][]).filter((r) => matches(r, filter));
    for (const r of rows) {
      const err = demoConstraints(table, { ...r, ...patch }, store);
      if (err) return { data: null, error: err };
    }
    rows.forEach((r) => Object.assign(r, patch));
    return { data: null, error: null };
  }
  const supabase = await createClient();
  let q = supabase.from(table).update(patch as never);
  for (const [k, v] of Object.entries(filter)) q = Array.isArray(v) ? q.in(k, v) : q.eq(k, v);
  const { error } = await q;
  return { data: null, error: error ? friendly(error) : null };
}

export async function remove<K extends TableName>(table: K, filter: Filter<Tables[K]>): Promise<Result> {
  if (isDemo) {
    const store = demoStore();
    (store as Record<string, unknown[]>)[table] = (store[table] as Tables[K][]).filter((r) => !matches(r, filter));
    return { data: null, error: null };
  }
  const supabase = await createClient();
  let q = supabase.from(table).delete();
  for (const [k, v] of Object.entries(filter)) q = Array.isArray(v) ? q.in(k, v) : q.eq(k, v);
  const { error } = await q;
  return { data: null, error: error ? friendly(error) : null };
}

/** Ocupación de canchas (reservado/bloqueado) sin exponer quién reservó. */
export async function occupancy(fieldIds: string[], from: string, to: string) {
  type Slot = { field_id: string; starts_at: string; ends_at: string; state: "reservado" | "bloqueado" };
  await connection();
  if (isDemo) {
    const s = demoStore();
    const out: Slot[] = [
      ...s.bookings.filter((b) => b.status === "pendiente" || b.status === "confirmada").map((b) => ({ ...b, state: "reservado" as const })),
      ...s.field_blocks.map((b) => ({ ...b, state: "bloqueado" as const })),
    ];
    return out.filter((o) => fieldIds.includes(o.field_id) && o.ends_at > from && o.starts_at < to)
      .map(({ field_id, starts_at, ends_at, state }) => ({ field_id, starts_at, ends_at, state }));
  }
  const supabase = await createClient();
  const { data, error } = await supabase.from("field_occupancy").select("*").in("field_id", fieldIds).lt("starts_at", to).gt("ends_at", from);
  if (error) throw new Error(error.message);
  return (data ?? []) as Slot[];
}

/** Llama a una función de Postgres (solo con Supabase; en modo demo cada acción resuelve su equivalente). */
export async function rpc<T = unknown>(fn: string, args: Record<string, unknown>): Promise<Result<T>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc(fn, args);
  return error ? { data: null, error: friendly(error) } : { data: data as T, error: null };
}

/** Código de invitación de un equipo: solo para su capitán o delegados. */
export async function teamInviteCode(teamId: string, userId: string): Promise<string | null> {
  if (isDemo) {
    const t = demoStore().teams.find((x) => x.id === teamId);
    const m = demoStore().team_members.find((x) => x.team_id === teamId && x.player_id === userId);
    return t && (t.captain_id === userId || (m?.status === "activo" && m.role !== "jugador")) ? t.invite_code ?? null : null;
  }
  return (await rpc<string>("team_invite_code", { p_team: teamId })).data;
}

export async function teamIdByInviteCode(code: string): Promise<string | null> {
  if (isDemo) return demoStore().teams.find((t) => t.invite_code === code)?.id ?? null;
  return (await rpc<string>("team_by_invite_code", { p_code: code })).data;
}

// ------------------------------------------------------------------ sesión
export const DEMO_COOKIE = "lf_demo_user";

export async function currentUserId(): Promise<string | null> {
  if (isDemo) return (await cookies()).get(DEMO_COOKIE)?.value ?? null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}

export async function currentUser(): Promise<Profile | null> {
  const id = await currentUserId();
  return id ? one("profiles", { id }) : null;
}

export { isDemo };
