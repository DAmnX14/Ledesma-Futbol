// Datos de ejemplo de Ledesma Fútbol.
// Es la única fuente: la usa la app en modo demo y scripts/generate-seed.ts para escribir supabase/seed.sql.
// Las fechas son relativas al día de hoy ("@D+3 21:00" = dentro de 3 días a las 21 h, hora de Jujuy),
// así la demo siempre tiene partidos próximos.

import type {
  Booking, Complex, Field, FieldBlock, Match, MatchCard, MatchGoal, MatchPlayer, PlayerRequest,
  PlayerRequestApplication, MatchApplication, Profile, Team, TeamMember, TeamSearchPost, Tournament, TournamentTeam,
} from "../types";

const uid = (prefix: string, n: number) => `${prefix}0000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
export const ids = {
  profile: (n: number) => uid("a", n),
  team: (n: number) => uid("b", n),
  complex: (n: number) => uid("c", n),
  field: (n: number) => uid("d", n),
  tournament: (n: number) => uid("e", n),
  match: (n: number) => uid("f", n),
  request: (n: number) => uid("1", n),
  booking: (n: number) => uid("2", n),
  post: (n: number) => uid("3", n),
  goal: (n: number) => uid("4", n),
  card: (n: number) => uid("5", n),
  block: (n: number) => uid("6", n),
};

/** Contraseña de todas las cuentas de prueba (solo para el seed local). */
export const DEMO_PASSWORD = "ledesma2027";

// ---------------------------------------------------------------- Jugadores
type P = [string, string, Profile["position"], Profile["level"], string, Profile["foot"], number];
const players: P[] = [
  // nombre, apodo, posición, nivel, barrio, pie, edad
  ["Matías Quispe", "Mati", "arquero", "avanzado", "Barrio Ledesma", "derecho", 28],
  ["Franco Cruz", "Pela", "defensor", "intermedio", "Barrio Ledesma", "derecho", 31],
  ["Diego Mamaní", "Chino", "mediocampista", "avanzado", "Barrio Ledesma", "izquierdo", 26],
  ["Lucas Flores", "Lucho", "delantero", "avanzado", "Centro", "derecho", 24],
  ["Ramiro Vargas", "Rami", "delantero", "intermedio", "Centro", "derecho", 22],
  ["Nicolás Tolaba", "Nico", "arquero", "intermedio", "La Loma", "derecho", 33],
  ["Sebastián Guanuco", "Seba", "defensor", "avanzado", "La Loma", "derecho", 29],
  ["Julián Choque", "Juli", "mediocampista", "intermedio", "La Loma", "ambos", 27],
  ["Agustín Sajama", "Agus", "delantero", "avanzado", "La Loma", "izquierdo", 23],
  ["Emanuel Ríos", "Ema", "mediocampista", "principiante", "La Loma", "derecho", 35],
  ["Gonzalo Cardozo", "Gonza", "arquero", "avanzado", "Calilegua", "derecho", 30],
  ["Brian Aramayo", "Bri", "defensor", "intermedio", "Calilegua", "derecho", 25],
  ["Facundo Liquín", "Facu", "mediocampista", "avanzado", "Calilegua", "derecho", 28],
  ["Ezequiel Copa", "Eze", "delantero", "intermedio", "Calilegua", "izquierdo", 21],
  ["Walter Zerpa", "Tano", "defensor", "principiante", "Calilegua", "derecho", 38],
  ["Martín Gutiérrez", "Tincho", "arquero", "intermedio", "Barrio Jardín", "derecho", 41],
  ["Pablo Sosa", "Pablito", "defensor", "intermedio", "Barrio Jardín", "derecho", 44],
  ["Claudio Herrera", "Cacho", "mediocampista", "avanzado", "Barrio Jardín", "derecho", 39],
  ["Raúl Benítez", "Rulo", "delantero", "intermedio", "Barrio Jardín", "ambos", 42],
  ["Héctor Valdez", "Toto", "mediocampista", "principiante", "Barrio Jardín", "izquierdo", 46],
  ["Kevin Palacios", "Kevo", "arquero", "principiante", "Fraile Pintado", "derecho", 19],
  ["Leandro Ortiz", "Lean", "defensor", "avanzado", "Fraile Pintado", "derecho", 27],
  ["Maximiliano Ruiz", "Maxi", "mediocampista", "intermedio", "Fraile Pintado", "derecho", 24],
  ["Alan Puca", "Alan", "delantero", "avanzado", "Fraile Pintado", "derecho", 20],
  ["Cristian Méndez", "Cris", "defensor", "intermedio", "Fraile Pintado", "izquierdo", 32],
  ["Tomás Aguirre", "Tomi", "arquero", "avanzado", "Centro", "derecho", 26],
  ["Iván Romero", "Ivo", "defensor", "intermedio", "Centro", "derecho", 29],
  ["Joaquín Medina", "Joaco", "mediocampista", "avanzado", "Centro", "derecho", 25],
  ["Santiago Paz", "Santi", "delantero", "intermedio", "Barrio San Martín", "izquierdo", 23],
  ["Rodrigo Ibarra", "Rodri", "mediocampista", "principiante", "Barrio San Martín", "derecho", 30],
];

const birth = (age: number) => `${2026 - age}-0${(age % 9) + 1}-15`;

export const profiles: Profile[] = [
  ...players.map(([full_name, nickname, position, level, zone, foot, age], i): Profile => ({
    id: ids.profile(i + 1),
    full_name, nickname, position, level, zone, foot,
    birth_date: birth(age),
    avatar_url: null,
    whatsapp: i % 3 === 0 ? `5493886${400000 + i}` : null, // números ficticios
    show_whatsapp: i % 3 === 0,
    // Jugadores libres (sin equipo fijo para la semana) marcados como disponibles
    is_available: [4, 9, 14, 19, 20, 29].includes(i),
    availability: [4, 9, 14, 19, 20, 29].includes(i)
      ? [{ day: 2, from: "20:00", to: "23:00" }, { day: 4, from: "21:00", to: "00:00" }, { day: 6, from: "17:00", to: "21:00" }]
      : [],
    is_admin: false,
  })),
  // Dueños de complejos
  ...[
    ["Jorge Arce", "Jorge"],
    ["Mónica Tejerina", "Moni"],
    ["Ricardo Burgos", "Richard"],
  ].map(([full_name, nickname], i): Profile => ({
    id: ids.profile(31 + i), full_name, nickname, birth_date: null, position: null, foot: null, level: null,
    zone: ["Barrio Ledesma", "La Loma", "Calilegua"][i], avatar_url: null, whatsapp: null, show_whatsapp: false,
    is_available: false, availability: [], is_admin: false,
  })),
  // Administrador
  {
    id: ids.profile(34), full_name: "Admin Ledesma Fútbol", nickname: "Admin", birth_date: null, position: null,
    foot: null, level: null, zone: "Centro", avatar_url: null, whatsapp: null, show_whatsapp: false,
    is_available: false, availability: [], is_admin: true,
  },
];

export const emails: Record<string, string> = Object.fromEntries(
  profiles.map((p, i) => [p.id, i < 30 ? `jugador${i + 1}@ledesmafutbol.test` : i < 33 ? `dueno${i - 29}@ledesmafutbol.test` : "admin@ledesmafutbol.test"]),
);

// ---------------------------------------------------------------- Equipos
type T = [string, string, string, string, string, Team["category"]];
const teamDefs: T[] = [
  ["Los Cañeros", "los-caneros", "#121212", "#D4A63A", "Barrio Ledesma", "libre"],
  ["Deportivo La Loma", "deportivo-la-loma", "#1B3A6B", "#FFFFFF", "La Loma", "libre"],
  ["Yungas FC", "yungas-fc", "#1E5631", "#F8F4E8", "Calilegua", "libre"],
  ["Unión Jardín", "union-jardin", "#7A1F1F", "#FFFFFF", "Barrio Jardín", "mas30"],
  ["Real Fraile", "real-fraile", "#5B2C83", "#E6CF94", "Fraile Pintado", "libre"],
  ["Sportivo Centro", "sportivo-centro", "#C9A227", "#121212", "Centro", "libre"],
];

export const teams: Team[] = teamDefs.map(([name, slug, color_primary, color_secondary, neighborhood, category], i) => ({
  id: ids.team(i + 1), name, slug, color_primary, color_secondary, neighborhood, category,
  modality: "f5", crest_url: null,
  description: `Equipo de fútbol 5 de ${neighborhood}. Jugamos para divertirnos y competir.`,
  captain_id: ids.profile(i * 5 + 2), // el segundo jugador de cada bloque es el capitán
  invite_code: `inv${slug.replace(/-/g, "").slice(0, 9)}`,
}));

export const teamMembers: TeamMember[] = teams.flatMap((t, ti) =>
  [0, 1, 2, 3, 4].map((k) => ({
    team_id: t.id,
    player_id: ids.profile(ti * 5 + k + 1),
    role: k === 1 ? "capitan" : k === 2 ? "delegado" : "jugador",
    status: "activo",
    shirt_number: [1, 2, 8, 9, 10][k],
  })),
);

// ---------------------------------------------------------------- Complejos y canchas
export const complexes: Complex[] = [
  {
    id: ids.complex(1), owner_id: ids.profile(31), name: "Complejo El Ingenio", slug: "complejo-el-ingenio",
    address: "Av. Libertad 1450, Libertador Gral. San Martín", neighborhood: "Barrio Ledesma",
    lat: -23.8085, lng: -64.7905, whatsapp: "5493886000001",
    description: "El complejo más completo de Ledesma: 3 canchas de sintético, vestuarios con agua caliente y buffet.",
    photos: [], services: ["vestuarios", "estacionamiento", "buffet", "iluminacion", "parrilla"],
    opens_at: "14:00:00", closes_at: "01:00:00", deposit_amount: 5000, is_featured: true,
  },
  {
    id: ids.complex(2), owner_id: ids.profile(32), name: "La Loma Fútbol 5", slug: "la-loma-futbol-5",
    address: "Calle Jujuy 320, La Loma", neighborhood: "La Loma",
    lat: -23.8021, lng: -64.7842, whatsapp: "5493886000002",
    description: "Canchas techadas para jugar llueva o truene. Ideal para la noche.",
    photos: [], services: ["vestuarios", "buffet", "iluminacion"],
    opens_at: "16:00:00", closes_at: "00:00:00", deposit_amount: 0, is_featured: true,
  },
  {
    id: ids.complex(3), owner_id: ids.profile(33), name: "Complejo Yungas", slug: "complejo-yungas",
    address: "Ruta 34 km 1.240, Calilegua", neighborhood: "Calilegua",
    lat: -23.7745, lng: -64.7701, whatsapp: "5493886000003",
    description: "Césped natural para fútbol 11 y sintético para fútbol 7, rodeado de verde.",
    photos: [], services: ["vestuarios", "estacionamiento", "parrilla", "iluminacion"],
    opens_at: "09:00:00", closes_at: "23:00:00", deposit_amount: 10000, is_featured: false,
  },
];

const f = (n: number, complex: number, name: string, modality: Field["modality"], surface: Field["surface"],
  is_covered: boolean, price: number, night: number | null, weekend: number | null): Field => ({
  id: ids.field(n), complex_id: ids.complex(complex), name, modality, surface, is_covered,
  price_per_hour: price, price_night: night, price_weekend: weekend, night_from: "20:00:00", is_active: true,
});

export const fields: Field[] = [
  f(1, 1, "Cancha 1 · Fútbol 5", "f5", "sintetico", false, 28000, 34000, 36000),
  f(2, 1, "Cancha 2 · Fútbol 5", "f5", "sintetico", false, 28000, 34000, 36000),
  f(3, 1, "Cancha 3 · Fútbol 7", "f7", "sintetico", false, 42000, 50000, 52000),
  f(4, 2, "Cancha Techada A", "f5", "sintetico", true, 30000, 36000, null),
  f(5, 2, "Cancha Techada B", "f5", "sintetico", true, 30000, 36000, null),
  f(6, 3, "Cancha Fútbol 7", "f7", "sintetico", false, 38000, 45000, 45000),
  f(7, 3, "Cancha Fútbol 11", "f11", "natural", false, 90000, 110000, 110000),
];

export const fieldBlocks: FieldBlock[] = [
  { id: ids.block(1), field_id: ids.field(1), starts_at: "@D+1 17:00", ends_at: "@D+1 19:00", reason: "Escuelita infantil" },
  { id: ids.block(2), field_id: ids.field(7), starts_at: "@D+2 09:00", ends_at: "@D+2 13:00", reason: "Mantenimiento del césped" },
];

// ---------------------------------------------------------------- Torneo en curso (liga de 6, 5 fechas)
export const tournaments: Tournament[] = [
  {
    id: ids.tournament(1), name: "Copa Ledesma de Verano", slug: "copa-ledesma-verano",
    organizer_id: ids.profile(31), complex_id: ids.complex(1), modality: "f5", category: "libre",
    format: "liga", max_teams: 6, entry_fee: 60000, starts_on: "@D-21", ends_on: "@D+14",
    rules: "Partidos de 2 tiempos de 25 minutos.\nVictoria 3 puntos, empate 1.\nTarjeta roja = 1 fecha de suspensión.\nTolerancia de 10 minutos para presentarse.",
    status: "en_curso", points_win: 3, points_draw: 1,
  },
  {
    id: ids.tournament(2), name: "Torneo Nocturno +30", slug: "torneo-nocturno-mas30",
    organizer_id: ids.profile(32), complex_id: ids.complex(2), modality: "f5", category: "mas30",
    format: "eliminacion", max_teams: 8, entry_fee: 45000, starts_on: "@D+20", ends_on: null,
    rules: "Eliminación directa. Empate: penales.", status: "inscripcion", points_win: 3, points_draw: 1,
  },
];

export const tournamentTeams: TournamentTeam[] = [
  ...teams.map((t) => ({ tournament_id: ids.tournament(1), team_id: t.id, status: "aceptado" as const, group_name: null, paid: true })),
  { tournament_id: ids.tournament(2), team_id: ids.team(4), status: "aceptado", group_name: null, paid: false },
];

// Fixture round robin (método del círculo) para 6 equipos
const rr: [number, number][][] = [
  [[1, 6], [2, 5], [3, 4]],
  [[6, 4], [5, 3], [1, 2]],
  [[2, 6], [3, 1], [4, 5]],
  [[6, 5], [1, 4], [2, 3]],
  [[3, 6], [4, 2], [5, 1]],
];
// Resultados de las 3 fechas jugadas
const scores: [number, number][][] = [
  [[4, 2], [3, 3], [2, 1]],
  [[1, 5], [2, 0], [3, 2]],
  [[2, 2], [1, 3], [4, 1]],
];

export const matches: Match[] = [];
export const matchGoals: MatchGoal[] = [];
export const matchPlayers: MatchPlayer[] = [];
export const matchCards: MatchCard[] = [];

let mn = 0, gn = 0;
const playersOf = (team: number) => [0, 1, 2, 3, 4].map((k) => ids.profile((team - 1) * 5 + k + 1));
rr.forEach((round, r) => {
  round.forEach(([h, a], k) => {
    const id = ids.match(++mn);
    const played = r < scores.length;
    const sc = played ? scores[r][k] : null;
    matches.push({
      id, kind: "torneo", status: played ? "jugado" : "confirmado",
      home_team_id: ids.team(h), away_team_id: ids.team(a),
      starts_at: `@D${(r - 3) * 7 >= 0 ? "+" : ""}${(r - 3) * 7 + 1} ${["20:00", "21:00", "22:00"][k]}`,
      modality: "f5", field_id: ids.field(1 + (k % 2)), venue_text: null,
      tournament_id: ids.tournament(1), round: r + 1, group_name: null,
      home_score: sc ? sc[0] : null, away_score: sc ? sc[1] : null, created_by: ids.profile(31),
    });
    if (!sc) return;
    for (const [team, goals] of [[h, sc[0]], [a, sc[1]]] as const) {
      const roster = playersOf(team);
      roster.forEach((p) => matchPlayers.push({ match_id: id, team_id: ids.team(team), player_id: p }));
      // los goles los reparten delanteros y volantes, con asistencias rotativas
      for (let g = 0; g < goals; g++) {
        const scorer = roster[[3, 4, 2, 3][(g + r + k) % 4]];
        const assist = roster[[2, 3, 4, 1][(g + r) % 4]];
        matchGoals.push({
          id: ids.goal(++gn), match_id: id, team_id: ids.team(team), player_id: scorer,
          assist_player_id: assist === scorer ? null : assist, minute: 4 + g * 9 + k, own_goal: false,
        });
      }
    }
  });
});

matchCards.push(
  { id: ids.card(1), match_id: ids.match(2), team_id: ids.team(2), player_id: ids.profile(7), color: "amarilla", minute: 12 },
  { id: ids.card(2), match_id: ids.match(4), team_id: ids.team(6), player_id: ids.profile(27), color: "roja", minute: 38 },
  { id: ids.card(3), match_id: ids.match(7), team_id: ids.team(5), player_id: ids.profile(22), color: "amarilla", minute: 20 },
  { id: ids.card(4), match_id: ids.match(9), team_id: ids.team(4), player_id: ids.profile(17), color: "amarilla", minute: 31 },
);

// Amistosos agendados, un desafío abierto y uno pendiente de respuesta
const friendly = (n: number, home: number, away: number | null, when: string, status: Match["status"], field: number | null, venue: string | null): Match => ({
  id: ids.match(n), kind: "amistoso", status, home_team_id: ids.team(home), away_team_id: away ? ids.team(away) : null,
  starts_at: when, modality: "f5", field_id: field ? ids.field(field) : null, venue_text: venue,
  tournament_id: null, round: null, group_name: null, home_score: null, away_score: null,
  created_by: teams[home - 1].captain_id,
});
matches.push(
  friendly(101, 1, 3, "@D+2 21:00", "confirmado", 4, null),
  friendly(102, 4, 6, "@D+3 20:00", "confirmado", 2, null),
  friendly(103, 2, 5, "@D+5 22:00", "propuesto", 5, null),
  { ...friendly(104, 6, null, "@D+6 19:00", "abierto", null, "Cancha a definir en Libertador"), notes: "Buscamos rival de nivel intermedio. La cancha se paga a medias." },
  { ...friendly(106, 5, null, "@D+4 22:00", "abierto", 1, null), notes: "Tenemos la cancha en El Ingenio. Buscamos rival tranqui, +30, para un partido con tercer tiempo." },
  { ...friendly(105, 3, 2, "@D-4 21:00", "jugado", 6, null), home_score: 3, away_score: 3 },
);

// ---------------------------------------------------------------- Reservas
const booking = (n: number, field: number, user: number, from: string, to: string, status: Booking["status"], price: number, paid: boolean, match: string | null = null): Booking => ({
  id: ids.booking(n), field_id: ids.field(field), user_id: ids.profile(user), starts_at: from, ends_at: to, status, price,
  is_paid: paid, deposit_amount: 0, payment_status: "sin_pago", mp_preference_id: null, mp_payment_id: null,
  match_id: match, contact_name: null, notes: null,
});
export const bookings: Booking[] = [
  booking(1, 4, 2, "@D+2 21:00", "@D+2 22:00", "confirmada", 36000, false, ids.match(101)),
  booking(2, 2, 17, "@D+3 20:00", "@D+3 21:00", "confirmada", 34000, true, ids.match(102)),
  booking(3, 5, 7, "@D+5 22:00", "@D+5 23:00", "pendiente", 36000, false, ids.match(103)),
  booking(4, 1, 27, "@D+0 21:00", "@D+0 22:00", "confirmada", 34000, true),
  booking(5, 1, 12, "@D+0 22:00", "@D+0 23:00", "pendiente", 34000, false),
  booking(6, 3, 22, "@D+1 20:00", "@D+1 21:00", "confirmada", 50000, false),
  booking(7, 6, 13, "@D+1 18:00", "@D+1 19:00", "pendiente", 38000, false),
  booking(8, 4, 9, "@D+0 20:00", "@D+0 21:00", "confirmada", 36000, true),
];
// Turnos del torneo reservados en El Ingenio
matches.filter((m) => m.kind === "torneo" && m.status === "confirmado").forEach((m, i) => {
  const [d, t] = m.starts_at.split(" ");
  const h = Number(t.slice(0, 2)) + 1;
  bookings.push(booking(20 + i, m.field_id === ids.field(1) ? 1 : 2, 31, m.starts_at, `${d} ${String(h).padStart(2, "0")}:00`, "confirmada", 0, true, m.id));
});

// ---------------------------------------------------------------- Me falta uno / Busco equipo
export const playerRequests: PlayerRequest[] = [
  {
    id: ids.request(1), team_id: ids.team(1), created_by: ids.profile(2), position: "arquero", needed: 1,
    starts_at: "@D+2 21:00", field_id: ids.field(4), venue_text: null, zone: "La Loma", level: "intermedio",
    modality: "f5", notes: "Nos falta un arquero para el amistoso contra Yungas. Se paga la cancha entre todos.", status: "abierto",
  },
  {
    id: ids.request(2), team_id: ids.team(4), created_by: ids.profile(17), position: "delantero", needed: 1,
    starts_at: "@D+3 20:00", field_id: ids.field(2), venue_text: null, zone: "Barrio Ledesma", level: null,
    modality: "f5", notes: "Buscamos un 9 para completar. Categoría +30, buena onda.", status: "abierto",
  },
  {
    id: ids.request(3), team_id: ids.team(5), created_by: ids.profile(22), position: null, needed: 2,
    starts_at: "@D+5 22:00", field_id: ids.field(5), venue_text: null, zone: "La Loma", level: "avanzado",
    modality: "f5", notes: "Faltan dos para el desafío con La Loma. Cualquier puesto.", status: "abierto",
  },
  {
    id: ids.request(4), team_id: ids.team(3), created_by: ids.profile(12), position: "defensor", needed: 1,
    starts_at: "@D+4 19:00", field_id: ids.field(6), venue_text: null, zone: "Calilegua", level: "principiante",
    modality: "f7", notes: "Picadito de fútbol 7 en Calilegua, nos falta un defensor.", status: "abierto",
  },
];

export const playerRequestApplications: PlayerRequestApplication[] = [
  { request_id: ids.request(1), player_id: ids.profile(21), message: "Atajo todos los jueves, cuenten conmigo.", status: "pendiente" },
  { request_id: ids.request(2), player_id: ids.profile(5), message: null, status: "pendiente" },
];

// ---------------------------------------------------------------- Busco rival: equipos postulados
export const matchApplications: MatchApplication[] = [
  { match_id: ids.match(104), team_id: ids.team(1), created_by: ids.profile(2), message: "¡Vamos! Nosotros llevamos pelota y pecheras.", status: "pendiente", created_at: "@D-1 18:30" },
  { match_id: ids.match(104), team_id: ids.team(4), created_by: ids.profile(17), message: "Somos +30, si les sirve nos sumamos.", status: "pendiente", created_at: "@D-1 21:10" },
  { match_id: ids.match(106), team_id: ids.team(2), created_by: ids.profile(7), message: null, status: "pendiente", created_at: "@D+0 09:15" },
];

export const teamSearchPosts: TeamSearchPost[] = [
  { id: ids.post(1), player_id: ids.profile(30), position: "mediocampista", zone: "Barrio San Martín", level: "principiante", modality: "f5", days: [2, 4], notes: "Me mudé hace poco, busco equipo para jugar los martes o jueves.", status: "abierto" },
  { id: ids.post(2), player_id: ids.profile(20), position: "mediocampista", zone: "Barrio Jardín", level: "principiante", modality: "f7", days: [6], notes: "Busco equipo +40 para los sábados.", status: "abierto" },
];
