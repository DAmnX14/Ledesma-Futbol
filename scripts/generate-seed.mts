// Genera supabase/seed.sql a partir de src/lib/seed/data.ts (la misma fuente que usa el modo demo).
// Uso: npm run seed:sql
import { writeFileSync } from "node:fs";
import * as d from "../src/lib/seed/data.ts";

const TZ = "America/Argentina/Jujuy";

function lit(v: unknown, col = ""): string {
  if (v === null || v === undefined) return "null";
  if (typeof v === "boolean") return v ? "true" : "false";
  if (typeof v === "number") return String(v);
  if (Array.isArray(v) && col === "availability") return `${lit(JSON.stringify(v))}::jsonb`;
  if (Array.isArray(v)) {
    if (col === "days") return `array[${v.join(",")}]::smallint[]`;
    return v.length ? `array[${v.map((x) => lit(x)).join(",")}]::text[]` : "'{}'::text[]";
  }
  if (typeof v === "object") return `${lit(JSON.stringify(v))}::jsonb`;
  const s = String(v);
  const rel = /^@D([+-]\d+)(?: (\d{2}:\d{2}))?$/.exec(s);
  if (rel) {
    const day = `((now() at time zone '${TZ}')::date + ${Number(rel[1])})`;
    return rel[2] ? `((${day} + time '${rel[2]}') at time zone '${TZ}')` : day;
  }
  return `'${s.replace(/'/g, "''")}'`;
}

function insert(table: string, rows: object[], conflict = "do nothing", columns?: string[]): string {
  if (!rows.length) return "";
  const cols = columns ?? Object.keys(rows[0]);
  const values = rows.map((r) => `  (${cols.map((c) => lit((r as Record<string, unknown>)[c], c)).join(", ")})`).join(",\n");
  return `insert into ${table} (${cols.join(", ")}) values\n${values}\non conflict ${conflict};\n\n`;
}

let sql = `-- =====================================================================
-- Ledesma Fútbol · Datos de ejemplo (generado por scripts/generate-seed.mts, no editar a mano)
-- 3 complejos, 7 canchas, 6 equipos, 30 jugadores, 1 torneo en curso + 1 con inscripción abierta,
-- amistosos, avisos de "Busco rival" con equipos postulados, reservas y avisos de "Me falta uno". Las fechas se calculan relativas al día en que se corre.
-- Cuentas de prueba: jugador1..30@ledesmafutbol.test, dueno1..3@ledesmafutbol.test, admin@ledesmafutbol.test
-- Contraseña de todas: ${d.DEMO_PASSWORD}
-- =====================================================================

begin;

-- Usuarios de auth (el trigger handle_new_user crea el perfil básico)
`;

for (const p of d.profiles) {
  const email = d.emails[p.id];
  sql += `insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', '${p.id}', 'authenticated', 'authenticated', '${email}', crypt('${d.DEMO_PASSWORD}', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', ${lit({ full_name: p.full_name })}, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), '${p.id}', '${p.id}', ${lit({ sub: p.id, email })}, 'email', now(), now(), now())
on conflict do nothing;
`;
}

const profileCols = ["id", "full_name", "nickname", "birth_date", "position", "foot", "level", "zone", "avatar_url", "whatsapp", "show_whatsapp", "is_available", "availability", "is_admin"];
sql += "\n" + insert("profiles", d.profiles, `(id) do update set ${profileCols.slice(1).map((c) => `${c} = excluded.${c}`).join(", ")}`, profileCols);
sql += insert("teams", d.teams);
sql += insert("team_members", d.teamMembers, "(team_id, player_id) do update set role = excluded.role, status = excluded.status, shirt_number = excluded.shirt_number");
sql += insert("complexes", d.complexes);
sql += insert("fields", d.fields);
sql += insert("field_blocks", d.fieldBlocks);
sql += insert("tournaments", d.tournaments);
sql += insert("tournament_teams", d.tournamentTeams);
sql += insert("matches", d.matches.map((m) => ({ ...m, notes: m.notes ?? null })));
sql += insert("match_players", d.matchPlayers);
sql += insert("match_goals", d.matchGoals);
sql += insert("match_cards", d.matchCards);
sql += insert("bookings", d.bookings);
sql += insert("player_requests", d.playerRequests);
sql += insert("player_request_applications", d.playerRequestApplications);
sql += insert("team_search_posts", d.teamSearchPosts);
sql += insert("match_applications", d.matchApplications);
sql += "commit;\n";

writeFileSync(new URL("../supabase/seed.sql", import.meta.url), sql);
console.log("supabase/seed.sql generado");
