-- =====================================================================
-- Ledesma Fútbol · Esquema principal
-- Zona horaria de referencia: America/Argentina/Jujuy (UTC-3)
-- =====================================================================

create extension if not exists btree_gist;
create extension if not exists pgcrypto;

-- ---------- Tipos ----------------------------------------------------
create type player_position as enum ('arquero', 'defensor', 'mediocampista', 'delantero');
create type dominant_foot   as enum ('derecho', 'izquierdo', 'ambos');
create type skill_level     as enum ('principiante', 'intermedio', 'avanzado');
create type team_category   as enum ('libre', 'mas30', 'mas40', 'femenino', 'mixto');
create type modality        as enum ('f5', 'f7', 'f8', 'f11');
create type member_role     as enum ('capitan', 'delegado', 'jugador');
create type member_status   as enum ('activo', 'invitado', 'solicitado');
create type field_surface   as enum ('sintetico', 'natural');
create type booking_status  as enum ('pendiente', 'confirmada', 'rechazada', 'cancelada');
create type payment_status  as enum ('sin_pago', 'pendiente', 'aprobado', 'reintegrado');
create type match_kind      as enum ('amistoso', 'torneo');
create type match_status    as enum ('abierto', 'propuesto', 'confirmado', 'rechazado', 'jugado', 'cancelado');
create type card_color      as enum ('amarilla', 'roja');
create type tournament_format as enum ('liga', 'eliminacion', 'grupos_playoffs');
create type tournament_status as enum ('inscripcion', 'en_curso', 'finalizado');
create type entry_status    as enum ('pendiente', 'aceptado', 'rechazado');
create type post_status     as enum ('abierto', 'cubierto', 'cerrado');
create type application_status as enum ('pendiente', 'aceptada', 'rechazada');

-- ---------- Perfiles (1:1 con auth.users) ----------------------------
create table profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  full_name     text not null,
  nickname      text,
  birth_date    date,
  position      player_position,
  foot          dominant_foot,
  level         skill_level,
  zone          text,                          -- barrio / localidad
  avatar_url    text,
  whatsapp      text,                          -- formato internacional sin "+": 549388...
  show_whatsapp boolean not null default false, -- permiso explícito para mostrarlo
  is_available  boolean not null default false, -- "Disponible para jugar"
  availability  jsonb   not null default '[]',  -- [{ "day": 4, "from": "20:00", "to": "23:00" }]
  is_admin      boolean not null default false,
  created_at    timestamptz not null default now()
);

-- ---------- Equipos --------------------------------------------------
create table teams (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  slug            text not null unique,
  crest_url       text,
  color_primary   text not null default '#121212',
  color_secondary text not null default '#D4A63A',
  neighborhood    text,
  category        team_category not null default 'libre',
  modality        modality not null default 'f5',
  description     text,
  captain_id      uuid not null references profiles (id),
  invite_code     text not null unique default encode(gen_random_bytes(6), 'hex'),
  created_at      timestamptz not null default now()
);

create table team_members (
  team_id      uuid not null references teams (id) on delete cascade,
  player_id    uuid not null references profiles (id) on delete cascade,
  role         member_role not null default 'jugador',
  status       member_status not null default 'activo',
  shirt_number smallint,
  created_at   timestamptz not null default now(),
  primary key (team_id, player_id)
);
create index on team_members (player_id);

-- ---------- Complejos, canchas y turnos ------------------------------
create table complexes (
  id             uuid primary key default gen_random_uuid(),
  owner_id       uuid not null references profiles (id),
  name           text not null,
  slug           text not null unique,
  address        text not null,
  neighborhood   text,
  lat            double precision,
  lng            double precision,
  whatsapp       text not null check (whatsapp ~ '^[0-9]{10,15}$'), -- botón obligatorio
  description    text,
  photos         text[] not null default '{}',
  services       text[] not null default '{}', -- vestuarios, estacionamiento, buffet, iluminacion, parrilla
  opens_at       time not null default '09:00',
  closes_at      time not null default '00:00', -- <= opens_at significa "pasada la medianoche"
  deposit_amount numeric(10,2) not null default 0, -- seña (Mercado Pago, opcional)
  is_featured    boolean not null default false,
  created_at     timestamptz not null default now()
);

create table fields (
  id             uuid primary key default gen_random_uuid(),
  complex_id     uuid not null references complexes (id) on delete cascade,
  name           text not null,
  modality       modality not null,
  surface        field_surface not null default 'sintetico',
  is_covered     boolean not null default false,
  price_per_hour numeric(10,2) not null,
  price_night    numeric(10,2),             -- desde night_from
  price_weekend  numeric(10,2),             -- sábado y domingo
  night_from     time not null default '20:00',
  is_active      boolean not null default true,
  created_at     timestamptz not null default now()
);
create index on fields (complex_id);

-- Turnos bloqueados por el dueño (mantenimiento, escuelita, etc.)
create table field_blocks (
  id        uuid primary key default gen_random_uuid(),
  field_id  uuid not null references fields (id) on delete cascade,
  starts_at timestamptz not null,
  ends_at   timestamptz not null,
  reason    text,
  check (ends_at > starts_at),
  exclude using gist (field_id with =, tstzrange(starts_at, ends_at) with &&)
);

-- ---------- Partidos -------------------------------------------------
create table tournaments (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  slug         text not null unique,
  organizer_id uuid not null references profiles (id),
  complex_id   uuid references complexes (id),
  modality     modality not null,
  category     team_category not null default 'libre',
  format       tournament_format not null default 'liga',
  max_teams    smallint not null check (max_teams between 2 and 64),
  entry_fee    numeric(10,2) not null default 0,
  starts_on    date not null,
  ends_on      date,
  rules        text,
  status       tournament_status not null default 'inscripcion',
  points_win   smallint not null default 3,
  points_draw  smallint not null default 1,
  created_at   timestamptz not null default now()
);

create table tournament_teams (
  tournament_id uuid not null references tournaments (id) on delete cascade,
  team_id       uuid not null references teams (id) on delete cascade,
  status        entry_status not null default 'pendiente',
  group_name    text,
  paid          boolean not null default false,
  created_at    timestamptz not null default now(),
  primary key (tournament_id, team_id)
);

create table matches (
  id              uuid primary key default gen_random_uuid(),
  kind            match_kind not null default 'amistoso',
  status          match_status not null default 'propuesto',
  home_team_id    uuid not null references teams (id),
  away_team_id    uuid references teams (id),     -- null = desafío abierto
  starts_at       timestamptz not null,
  modality        modality not null,
  field_id        uuid references fields (id),
  venue_text      text,                           -- si la cancha no está en la plataforma
  tournament_id   uuid references tournaments (id) on delete cascade,
  round           smallint,
  group_name      text,
  home_score      smallint check (home_score >= 0),
  away_score      smallint check (away_score >= 0),
  created_by      uuid references profiles (id),
  created_at      timestamptz not null default now(),
  check (away_team_id is null or away_team_id <> home_team_id),
  check (kind = 'amistoso' or tournament_id is not null)
);
create index on matches (home_team_id);
create index on matches (away_team_id);
create index on matches (tournament_id);
create index on matches (starts_at);

-- Chat / comentarios internos para acordar un desafío (contrapropuestas incluidas)
create table match_messages (
  id                 uuid primary key default gen_random_uuid(),
  match_id           uuid not null references matches (id) on delete cascade,
  author_id          uuid not null references profiles (id),
  body               text not null,
  proposed_starts_at timestamptz,
  created_at         timestamptz not null default now()
);

create table match_players (
  match_id  uuid not null references matches (id) on delete cascade,
  team_id   uuid not null references teams (id),
  player_id uuid not null references profiles (id),
  primary key (match_id, player_id)
);

create table match_goals (
  id               uuid primary key default gen_random_uuid(),
  match_id         uuid not null references matches (id) on delete cascade,
  team_id          uuid not null references teams (id),
  player_id        uuid references profiles (id),
  assist_player_id uuid references profiles (id),
  minute           smallint,
  own_goal         boolean not null default false
);

create table match_cards (
  id        uuid primary key default gen_random_uuid(),
  match_id  uuid not null references matches (id) on delete cascade,
  team_id   uuid not null references teams (id),
  player_id uuid not null references profiles (id),
  color     card_color not null,
  minute    smallint
);

create table fair_play_ratings (
  match_id      uuid not null references matches (id) on delete cascade,
  rater_team_id uuid not null references teams (id),
  rated_team_id uuid not null references teams (id),
  score         smallint not null check (score between 1 and 5),
  comment       text,
  primary key (match_id, rater_team_id)
);

create table sanctions (
  id                uuid primary key default gen_random_uuid(),
  tournament_id     uuid not null references tournaments (id) on delete cascade,
  team_id           uuid not null references teams (id),
  player_id         uuid not null references profiles (id),
  matches_suspended smallint not null default 1,
  reason            text,
  created_at        timestamptz not null default now()
);

-- ---------- Reservas -------------------------------------------------
create table bookings (
  id                uuid primary key default gen_random_uuid(),
  field_id          uuid not null references fields (id) on delete cascade,
  user_id           uuid not null references profiles (id),
  starts_at         timestamptz not null,
  ends_at           timestamptz not null,
  status            booking_status not null default 'pendiente',
  price             numeric(10,2) not null,
  is_paid           boolean not null default false,
  deposit_amount    numeric(10,2) not null default 0,
  payment_status    payment_status not null default 'sin_pago',
  mp_preference_id  text,   -- Mercado Pago (preparado para la seña)
  mp_payment_id     text,
  match_id          uuid references matches (id) on delete set null,
  contact_name      text,
  notes             text,
  created_at        timestamptz not null default now(),
  check (ends_at > starts_at),
  -- Nunca dos reservas activas en la misma cancha y horario superpuesto
  constraint bookings_no_overlap exclude using gist (
    field_id with =, tstzrange(starts_at, ends_at) with &&
  ) where (status in ('pendiente', 'confirmada'))
);
create index on bookings (user_id);

-- Una reserva tampoco puede pisar un turno bloqueado
create function check_booking_not_blocked() returns trigger language plpgsql as $$
begin
  if new.status in ('pendiente', 'confirmada') and exists (
    select 1 from field_blocks b
    where b.field_id = new.field_id
      and tstzrange(b.starts_at, b.ends_at) && tstzrange(new.starts_at, new.ends_at)
  ) then
    raise exception 'El turno está bloqueado por el complejo' using errcode = '23P01';
  end if;
  return new;
end $$;
create trigger bookings_not_blocked before insert or update on bookings
  for each row execute function check_booking_not_blocked();

-- ---------- "Me falta uno" y "Busco equipo" --------------------------
create table player_requests (
  id           uuid primary key default gen_random_uuid(),
  team_id      uuid not null references teams (id) on delete cascade,
  created_by   uuid not null references profiles (id),
  position     player_position,
  needed       smallint not null default 1 check (needed > 0),
  starts_at    timestamptz not null,
  field_id     uuid references fields (id),
  venue_text   text,
  zone         text,
  level        skill_level,
  modality     modality not null default 'f5',
  notes        text,
  status       post_status not null default 'abierto',
  created_at   timestamptz not null default now()
);

create table player_request_applications (
  request_id uuid not null references player_requests (id) on delete cascade,
  player_id  uuid not null references profiles (id) on delete cascade,
  message    text,
  status     application_status not null default 'pendiente',
  created_at timestamptz not null default now(),
  primary key (request_id, player_id)
);

create table team_search_posts (
  id         uuid primary key default gen_random_uuid(),
  player_id  uuid not null references profiles (id) on delete cascade,
  position   player_position,
  zone       text,
  level      skill_level,
  modality   modality,
  days       smallint[] not null default '{}', -- 0=domingo … 6=sábado
  notes      text,
  status     post_status not null default 'abierto',
  created_at timestamptz not null default now()
);

-- ---------- Notificaciones -------------------------------------------
create table notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references profiles (id) on delete cascade,
  type       text not null, -- invitacion, solicitud, desafio, postulacion, reserva, torneo
  title      text not null,
  body       text,
  link       text,
  read_at    timestamptz,
  created_at timestamptz not null default now()
);
create index on notifications (user_id, created_at desc);

-- ---------- Vistas de estadísticas -----------------------------------
-- Ocupación pública de canchas: expone solo horarios, nunca quién reservó.
create view field_occupancy as
  select field_id, starts_at, ends_at, 'reservado'::text as state from bookings
   where status in ('pendiente', 'confirmada')
  union all
  select field_id, starts_at, ends_at, 'bloqueado' from field_blocks;

create view player_stats as
  select p.id as player_id,
         (select count(*) from match_players mp join matches m on m.id = mp.match_id
           where mp.player_id = p.id and m.status = 'jugado') as matches_played,
         (select count(*) from match_goals g where g.player_id = p.id and not g.own_goal) as goals,
         (select count(*) from match_goals g where g.assist_player_id = p.id) as assists
    from profiles p;

create view tournament_standings with (security_invoker = true) as
  with results as (
    select m.tournament_id, m.group_name, m.home_team_id as team_id,
           m.home_score as gf, m.away_score as ga
      from matches m where m.kind = 'torneo' and m.status = 'jugado'
    union all
    select m.tournament_id, m.group_name, m.away_team_id, m.away_score, m.home_score
      from matches m where m.kind = 'torneo' and m.status = 'jugado'
  )
  select r.tournament_id, r.team_id, max(r.group_name) as group_name,
         count(*)                                   as played,
         count(*) filter (where gf > ga)            as won,
         count(*) filter (where gf = ga)            as drawn,
         count(*) filter (where gf < ga)            as lost,
         sum(gf)                                    as goals_for,
         sum(ga)                                    as goals_against,
         sum(gf) - sum(ga)                          as goal_diff,
         sum(case when gf > ga then t.points_win when gf = ga then t.points_draw else 0 end) as points
    from results r join tournaments t on t.id = r.tournament_id
   group by r.tournament_id, r.team_id;

create view tournament_scorers with (security_invoker = true) as
  select m.tournament_id, g.player_id, g.team_id, count(*) as goals
    from match_goals g join matches m on m.id = g.match_id
   where m.kind = 'torneo' and not g.own_goal and g.player_id is not null
   group by m.tournament_id, g.player_id, g.team_id;

-- ---------- Alta automática del perfil -------------------------------
create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}');
begin
  -- El formulario de registro manda los datos del jugador como metadata del alta
  insert into profiles (id, full_name, nickname, birth_date, position, foot, level, zone, whatsapp, show_whatsapp, avatar_url)
  values (new.id,
          coalesce(m ->> 'full_name', m ->> 'name', split_part(new.email, '@', 1)),
          nullif(m ->> 'nickname', ''),
          nullif(m ->> 'birth_date', '')::date,
          nullif(m ->> 'position', '')::player_position,
          nullif(m ->> 'foot', '')::dominant_foot,
          nullif(m ->> 'level', '')::skill_level,
          nullif(m ->> 'zone', ''),
          nullif(regexp_replace(coalesce(m ->> 'whatsapp', ''), '\D', '', 'g'), ''),
          coalesce((m ->> 'show_whatsapp')::boolean, false),
          coalesce(m ->> 'avatar_url', m ->> 'picture'))
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- El creador de un equipo queda como capitán activo
create function add_captain_membership() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into team_members (team_id, player_id, role, status)
  values (new.id, new.captain_id, 'capitan', 'activo')
  on conflict (team_id, player_id) do update set role = 'capitan', status = 'activo';
  return new;
end $$;
create trigger teams_add_captain after insert on teams
  for each row execute function add_captain_membership();
