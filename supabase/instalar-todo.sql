-- Ledesma Fútbol · instalación completa (tablas, seguridad, recordatorios y datos de ejemplo)
-- Pegar entero en un proyecto de Supabase NUEVO y vacío → SQL Editor → Run.
-- Generado con npm run db:bundle: no editar a mano.

-- ===== 20261218000001_schema.sql =====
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


-- ===== 20261218000002_security.sql =====
-- =====================================================================
-- Ledesma Fútbol · Seguridad a nivel de fila (RLS) y notificaciones
-- Regla general: todo lo público se puede leer; cada usuario edita solo lo suyo.
-- =====================================================================

-- ---------- Funciones auxiliares (security definer para evitar recursión) ----
create function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from profiles where id = auth.uid()), false)
$$;

-- Capitán o delegado activo del equipo
create function is_team_manager(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from teams where id = t and captain_id = auth.uid())
      or exists (select 1 from team_members where team_id = t and player_id = auth.uid()
                  and status = 'activo' and role in ('capitan', 'delegado'))
$$;

create function owns_complex(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from complexes where id = c and owner_id = auth.uid())
$$;

create function owns_field(f uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from fields fi join complexes c on c.id = fi.complex_id
                  where fi.id = f and c.owner_id = auth.uid())
$$;

create function organizes_tournament(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from tournaments where id = t and organizer_id = auth.uid())
$$;

-- Puede cargar datos de un partido: capitanes de ambos equipos u organizador del torneo
create function can_manage_match(m uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from matches x where x.id = m and (
      is_team_manager(x.home_team_id)
      or (x.away_team_id is not null and is_team_manager(x.away_team_id))
      or (x.tournament_id is not null and organizes_tournament(x.tournament_id))
    )
  ) or is_admin()
$$;

-- ---------- Activar RLS ----------------------------------------------
alter table profiles                    enable row level security;
alter table teams                       enable row level security;
alter table team_members                enable row level security;
alter table complexes                   enable row level security;
alter table fields                      enable row level security;
alter table field_blocks                enable row level security;
alter table bookings                    enable row level security;
alter table tournaments                 enable row level security;
alter table tournament_teams            enable row level security;
alter table matches                     enable row level security;
alter table match_messages              enable row level security;
alter table match_players               enable row level security;
alter table match_goals                 enable row level security;
alter table match_cards                 enable row level security;
alter table fair_play_ratings           enable row level security;
alter table sanctions                   enable row level security;
alter table player_requests             enable row level security;
alter table player_request_applications enable row level security;
alter table team_search_posts           enable row level security;
alter table notifications               enable row level security;

-- ---------- Perfiles -------------------------------------------------
create policy "perfiles públicos" on profiles for select using (true);
create policy "edita su perfil" on profiles for update
  using (id = auth.uid() or is_admin())
  with check (id = auth.uid() or is_admin());
-- Nadie se autoasciende a admin
create function protect_admin_flag() returns trigger language plpgsql as $$
begin
  if new.is_admin is distinct from old.is_admin and not is_admin() then
    new.is_admin := old.is_admin;
  end if;
  return new;
end $$;
create trigger profiles_protect_admin before update on profiles
  for each row execute function protect_admin_flag();

-- El WhatsApp de un jugador solo se ve si dio permiso (o si es el propio perfil).
-- La app lee perfiles siempre a través de esta vista.
create view public_profiles as
  select id, full_name, nickname, birth_date, position, foot, level, zone, avatar_url,
         case when show_whatsapp or id = auth.uid() then whatsapp end as whatsapp,
         show_whatsapp, is_available, availability, is_admin, created_at
    from profiles;
grant select on public_profiles to anon, authenticated;
-- Sin acceso directo a la columna whatsapp de la tabla
revoke select on profiles from anon, authenticated;
grant select (id, full_name, nickname, birth_date, position, foot, level, zone, avatar_url,
              show_whatsapp, is_available, availability, is_admin, created_at)
  on profiles to anon, authenticated;

-- ---------- Equipos --------------------------------------------------
create policy "equipos públicos" on teams for select using (true);
create policy "crea equipo como capitán" on teams for insert to authenticated
  with check (captain_id = auth.uid());
create policy "capitán edita equipo" on teams for update
  using (is_team_manager(id) or is_admin());
create policy "capitán borra equipo" on teams for delete
  using (captain_id = auth.uid() or is_admin());

create policy "planteles públicos" on team_members for select using (true);
-- El capitán invita, o el jugador pide unirse (siempre como jugador raso)
create policy "invitar o pedir unirse" on team_members for insert to authenticated
  with check (
    (is_team_manager(team_id) and status in ('invitado', 'activo'))
    or (player_id = auth.uid() and status = 'solicitado' and role = 'jugador')
  );
-- El capitán acepta solicitudes / cambia roles; el jugador acepta su invitación
create policy "gestionar membresía" on team_members for update
  using (is_team_manager(team_id) or (player_id = auth.uid() and status = 'invitado'))
  with check (is_team_manager(team_id) or (player_id = auth.uid() and status = 'activo' and role = 'jugador'));
create policy "salir o dar de baja" on team_members for delete
  using (is_team_manager(team_id) or player_id = auth.uid());

-- ---------- Complejos y canchas --------------------------------------
create policy "complejos públicos" on complexes for select using (true);
create policy "registra su complejo" on complexes for insert to authenticated
  with check (owner_id = auth.uid());
create policy "dueño edita complejo" on complexes for update
  using (owner_id = auth.uid() or is_admin()) with check (owner_id = auth.uid() or is_admin());
create policy "dueño borra complejo" on complexes for delete
  using (owner_id = auth.uid() or is_admin());

create policy "canchas públicas" on fields for select using (true);
create policy "dueño gestiona canchas" on fields for all
  using (owns_complex(complex_id) or is_admin())
  with check (owns_complex(complex_id) or is_admin());

create policy "bloqueos públicos" on field_blocks for select using (true);
create policy "dueño bloquea turnos" on field_blocks for all
  using (owns_field(field_id) or is_admin())
  with check (owns_field(field_id) or is_admin());

-- ---------- Reservas -------------------------------------------------
-- Cada uno ve sus reservas; el dueño ve las de sus canchas. La grilla pública usa field_occupancy.
create policy "ver reservas propias o de mis canchas" on bookings for select
  using (user_id = auth.uid() or owns_field(field_id) or is_admin());
create policy "reservar" on bookings for insert to authenticated
  with check (user_id = auth.uid() and status = 'pendiente' and is_paid = false);
-- El dueño acepta/rechaza/marca pagada; el usuario solo puede cancelar la suya
create policy "dueño gestiona reservas" on bookings for update
  using (owns_field(field_id) or is_admin());
create policy "usuario cancela su reserva" on bookings for update
  using (user_id = auth.uid() and status in ('pendiente', 'confirmada'))
  with check (user_id = auth.uid() and status = 'cancelada');

-- ---------- Torneos --------------------------------------------------
create policy "torneos públicos" on tournaments for select using (true);
-- Solo administradores o dueños de complejos crean torneos
create policy "crear torneo" on tournaments for insert to authenticated
  with check (organizer_id = auth.uid() and (is_admin()
    or exists (select 1 from complexes where owner_id = auth.uid())));
create policy "organizador edita torneo" on tournaments for update
  using (organizer_id = auth.uid() or is_admin());
create policy "organizador borra torneo" on tournaments for delete
  using (organizer_id = auth.uid() or is_admin());

create policy "inscriptos públicos" on tournament_teams for select using (true);
create policy "capitán inscribe equipo" on tournament_teams for insert to authenticated
  with check (is_team_manager(team_id) and status = 'pendiente' and paid = false);
create policy "organizador acepta inscripciones" on tournament_teams for update
  using (organizes_tournament(tournament_id) or is_admin());
create policy "baja de inscripción" on tournament_teams for delete
  using (organizes_tournament(tournament_id) or is_team_manager(team_id) or is_admin());

create policy "sanciones públicas" on sanctions for select using (true);
create policy "organizador sanciona" on sanctions for all
  using (organizes_tournament(tournament_id) or is_admin())
  with check (organizes_tournament(tournament_id) or is_admin());

-- ---------- Partidos -------------------------------------------------
create policy "partidos públicos" on matches for select using (true);
create policy "crear partido" on matches for insert to authenticated
  with check (
    (kind = 'amistoso' and is_team_manager(home_team_id) and created_by = auth.uid())
    or (kind = 'torneo' and (organizes_tournament(tournament_id) or is_admin()))
  );
create policy "gestionar partido" on matches for update
  using (can_manage_match(id)
    -- un capitán puede tomar un desafío abierto
    or (status = 'abierto' and away_team_id is null))
  with check (can_manage_match(id) or is_team_manager(home_team_id)
    or (away_team_id is not null and is_team_manager(away_team_id)));
create policy "borrar partido" on matches for delete
  using (can_manage_match(id));

create policy "chat del partido" on match_messages for select using (can_manage_match(match_id));
create policy "escribir en el partido" on match_messages for insert to authenticated
  with check (author_id = auth.uid() and can_manage_match(match_id));

create policy "formaciones públicas" on match_players for select using (true);
create policy "cargar formaciones" on match_players for all
  using (can_manage_match(match_id)) with check (can_manage_match(match_id));
create policy "goles públicos" on match_goals for select using (true);
create policy "cargar goles" on match_goals for all
  using (can_manage_match(match_id)) with check (can_manage_match(match_id));
create policy "tarjetas públicas" on match_cards for select using (true);
create policy "cargar tarjetas" on match_cards for all
  using (can_manage_match(match_id)) with check (can_manage_match(match_id));

create policy "fair play público" on fair_play_ratings for select using (true);
create policy "valorar rival" on fair_play_ratings for insert to authenticated
  with check (is_team_manager(rater_team_id) and exists (
    select 1 from matches m where m.id = match_id and m.status = 'jugado'
      and rater_team_id in (m.home_team_id, m.away_team_id)
      and rated_team_id in (m.home_team_id, m.away_team_id)
      and rater_team_id <> rated_team_id));

-- ---------- Me falta uno / Busco equipo ------------------------------
create policy "avisos públicos" on player_requests for select using (true);
create policy "capitán publica aviso" on player_requests for all
  using (is_team_manager(team_id)) with check (is_team_manager(team_id) and created_by = auth.uid());

create policy "ver postulaciones" on player_request_applications for select
  using (player_id = auth.uid() or exists (
    select 1 from player_requests r where r.id = request_id and is_team_manager(r.team_id)));
create policy "postularse" on player_request_applications for insert to authenticated
  with check (player_id = auth.uid() and status = 'pendiente');
create policy "capitán responde postulación" on player_request_applications for update
  using (exists (select 1 from player_requests r where r.id = request_id and is_team_manager(r.team_id)));
create policy "retirar postulación" on player_request_applications for delete
  using (player_id = auth.uid());

create policy "busco equipo público" on team_search_posts for select using (true);
create policy "jugador publica búsqueda" on team_search_posts for all
  using (player_id = auth.uid()) with check (player_id = auth.uid());

-- ---------- Notificaciones -------------------------------------------
create policy "mis notificaciones" on notifications for select using (user_id = auth.uid());
create policy "marcar leídas" on notifications for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());
-- Se insertan solo desde triggers (security definer)

create function notify(p_user uuid, p_type text, p_title text, p_body text, p_link text) returns void
language sql security definer set search_path = public as $$
  insert into notifications (user_id, type, title, body, link)
  select p_user, p_type, p_title, p_body, p_link where p_user is not null;
$$;

create function team_captain(t uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select captain_id from teams where id = t
$$;

create function on_team_member_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare t teams;
begin
  select * into t from teams where id = new.team_id;
  if tg_op = 'INSERT' and new.status = 'invitado' then
    perform notify(new.player_id, 'invitacion', 'Te invitaron a ' || t.name,
                   'Aceptá la invitación para sumarte al plantel.', '/equipos/' || t.slug);
  elsif tg_op = 'INSERT' and new.status = 'solicitado' then
    perform notify(t.captain_id, 'solicitud', 'Nuevo pedido para unirse a ' || t.name,
                   null, '/equipos/' || t.slug);
  elsif tg_op = 'UPDATE' and old.status = 'solicitado' and new.status = 'activo' then
    perform notify(new.player_id, 'solicitud', 'Ya sos parte de ' || t.name, null, '/equipos/' || t.slug);
  end if;
  return new;
end $$;
create trigger team_members_notify after insert or update on team_members
  for each row execute function on_team_member_change();

create function on_match_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare home text; away text;
begin
  if new.kind <> 'amistoso' or new.away_team_id is null then return new; end if;
  select name into home from teams where id = new.home_team_id;
  select name into away from teams where id = new.away_team_id;
  if new.status = 'propuesto' and (tg_op = 'INSERT' or old.away_team_id is distinct from new.away_team_id) then
    perform notify(team_captain(new.away_team_id), 'desafio', home || ' los desafía',
                   to_char(new.starts_at at time zone 'America/Argentina/Jujuy', 'DD/MM HH24:MI') || ' hs',
                   '/partidos/' || new.id);
  elsif tg_op = 'UPDATE' and old.status <> new.status and new.status in ('confirmado', 'rechazado') then
    perform notify(team_captain(new.home_team_id), 'desafio',
                   away || case when new.status = 'confirmado' then ' aceptó el desafío' else ' rechazó el desafío' end,
                   null, '/partidos/' || new.id);
  end if;
  return new;
end $$;
create trigger matches_notify after insert or update on matches
  for each row execute function on_match_change();

create function on_application_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare r player_requests; t teams; who text;
begin
  select * into r from player_requests where id = new.request_id;
  select * into t from teams where id = r.team_id;
  if tg_op = 'INSERT' then
    select coalesce(nickname, full_name) into who from profiles where id = new.player_id;
    perform notify(t.captain_id, 'postulacion', who || ' se postuló a tu aviso', r.notes, '/buscar/avisos/' || r.id);
  elsif old.status <> new.status then
    perform notify(new.player_id, 'postulacion',
                   case when new.status = 'aceptada' then '¡Te aceptaron en ' || t.name || '!'
                        else 'Tu postulación a ' || t.name || ' no fue aceptada' end,
                   null, '/buscar/avisos/' || r.id);
  end if;
  return new;
end $$;
create trigger applications_notify after insert or update on player_request_applications
  for each row execute function on_application_change();

create function on_booking_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare c complexes; f fields; cuando text;
begin
  select * into f from fields where id = new.field_id;
  select * into c from complexes where id = f.complex_id;
  cuando := to_char(new.starts_at at time zone 'America/Argentina/Jujuy', 'DD/MM HH24:MI') || ' hs';
  if tg_op = 'INSERT' then
    perform notify(c.owner_id, 'reserva', 'Nueva solicitud de reserva', f.name || ' · ' || cuando, '/panel/reservas');
  elsif old.status <> new.status and new.status in ('confirmada', 'rechazada') then
    perform notify(new.user_id, 'reserva',
                   case when new.status = 'confirmada' then 'Reserva confirmada' else 'Reserva rechazada' end,
                   c.name || ' · ' || f.name || ' · ' || cuando, '/perfil/reservas');
  end if;
  return new;
end $$;
create trigger bookings_notify after insert or update on bookings
  for each row execute function on_booking_change();

-- Tiempo real para chat de partidos y notificaciones
alter publication supabase_realtime add table notifications, match_messages;

-- ---------- Storage: fotos de perfil, escudos y fotos de complejos ----------
insert into storage.buckets (id, name, public) values
  ('avatars', 'avatars', true), ('crests', 'crests', true), ('complexes', 'complexes', true)
on conflict (id) do nothing;

create policy "imágenes públicas" on storage.objects for select
  using (bucket_id in ('avatars', 'crests', 'complexes'));
-- Cada usuario sube dentro de una carpeta con su propio id: <uid>/archivo.jpg
create policy "subir a mi carpeta" on storage.objects for insert to authenticated
  with check (bucket_id in ('avatars', 'crests', 'complexes') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "gestionar mis archivos" on storage.objects for update
  using ((storage.foldername(name))[1] = auth.uid()::text);
create policy "borrar mis archivos" on storage.objects for delete
  using ((storage.foldername(name))[1] = auth.uid()::text);

-- ---------- Unirse con el enlace de invitación ------------------------
-- Quien tiene el código entra directo al plantel (sin esperar aprobación).
create function join_team_by_code(p_code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare t uuid;
begin
  if auth.uid() is null then raise exception 'Necesitás iniciar sesión' using errcode = '42501'; end if;
  select id into t from teams where invite_code = p_code;
  if t is null then raise exception 'Código inválido' using errcode = 'P0002'; end if;
  insert into team_members (team_id, player_id, role, status) values (t, auth.uid(), 'jugador', 'activo')
  on conflict (team_id, player_id) do update set status = 'activo'
    where team_members.status in ('invitado', 'solicitado');
  return t;
end $$;
revoke execute on function join_team_by_code(text) from anon;

-- El código de invitación solo lo ven el capitán y los delegados
revoke select on teams from anon, authenticated;
grant select (id, name, slug, crest_url, color_primary, color_secondary, neighborhood, category, modality,
              description, captain_id, created_at) on teams to anon, authenticated;

create function team_invite_code(p_team uuid) returns text
language sql stable security definer set search_path = public as $$
  select invite_code from teams where id = p_team and is_team_manager(p_team)
$$;

create function team_by_invite_code(p_code text) returns uuid
language sql stable security definer set search_path = public as $$
  select id from teams where invite_code = p_code
$$;


-- ===== 20261218000003_reminders_admin.sql =====
-- =====================================================================
-- Ledesma Fútbol · Recordatorios de partidos y moderación
-- =====================================================================

-- ---------- Moderación: el administrador puede borrar o corregir contenido de cualquiera ----------
create policy "admin modera avisos" on player_requests for all using (is_admin()) with check (is_admin());
create policy "admin modera busco equipo" on team_search_posts for all using (is_admin()) with check (is_admin());
create policy "admin modera planteles" on team_members for all using (is_admin()) with check (is_admin());
create policy "admin modera inscripciones" on tournament_teams for all using (is_admin()) with check (is_admin());
create policy "admin crea partidos" on matches for insert to authenticated with check (is_admin());

-- ---------- Recordatorios 24 h y 2 h antes ----------
create table match_reminders (
  match_id uuid not null references matches (id) on delete cascade,
  kind     text not null check (kind in ('24h', '2h')),
  sent_at  timestamptz not null default now(),
  primary key (match_id, kind)
);
alter table match_reminders enable row level security; -- solo la usa la función

-- Crea notificaciones para todos los jugadores activos de los dos equipos.
-- Los emails se mandan desde la Edge Function "send-reminder-emails" (ver docs), leyendo estas notificaciones.
create function send_match_reminders() returns integer
language plpgsql security definer set search_path = public as $$
declare r record; total integer := 0;
begin
  for r in
    select m.id, m.starts_at, k.kind, h.name as home, a.name as away
      from matches m
      join teams h on h.id = m.home_team_id
      join teams a on a.id = m.away_team_id
      cross join (values ('24h', interval '24 hours'), ('2h', interval '2 hours')) as k(kind, lead)
     where m.status = 'confirmado'
       and m.starts_at between now() + k.lead - interval '15 minutes' and now() + k.lead + interval '15 minutes'
       and not exists (select 1 from match_reminders x where x.match_id = m.id and x.kind = k.kind)
  loop
    insert into match_reminders (match_id, kind) values (r.id, r.kind);
    insert into notifications (user_id, type, title, body, link)
    select distinct tm.player_id, 'recordatorio',
           case when r.kind = '24h' then 'Mañana jugás: ' else 'En 2 horas jugás: ' end || r.home || ' vs ' || r.away,
           to_char(r.starts_at at time zone 'America/Argentina/Jujuy', 'DD/MM HH24:MI') || ' hs',
           '/partidos/' || r.id
      from team_members tm
     where tm.status = 'activo'
       and tm.team_id in (select home_team_id from matches where id = r.id union select away_team_id from matches where id = r.id);
    total := total + 1;
  end loop;
  return total;
end $$;
revoke execute on function send_match_reminders() from anon, authenticated;

-- Programación cada 15 minutos con pg_cron (activar la extensión en Database → Extensions):
-- select cron.schedule('recordatorios-partidos', '*/15 * * * *', $$ select send_match_reminders() $$);


-- ===== 20261218000004_busco_rival.sql =====
-- Ledesma Fútbol · "Busco rival"
alter table matches add column notes text; -- detalle público del aviso
-- Un equipo publica un amistoso sin rival (matches.status = 'abierto', away_team_id null),
-- los demás equipos se postulan y el que publicó elige con quién jugar.

create table match_applications (
  match_id   uuid not null references matches (id) on delete cascade,
  team_id    uuid not null references teams (id) on delete cascade,
  created_by uuid not null references profiles (id),
  message    text,
  status     application_status not null default 'pendiente',
  created_at timestamptz not null default now(),
  primary key (match_id, team_id)
);
create index on match_applications (team_id);

-- El aviso tiene que estar abierto, sin rival y el equipo no puede postularse a su propio partido
create function check_match_application() returns trigger
language plpgsql security definer set search_path = public as $$
declare m matches;
begin
  select * into m from matches where id = new.match_id;
  if tg_op = 'INSERT' and (m.status <> 'abierto' or m.away_team_id is not null or m.starts_at < now()) then
    raise exception 'Este partido ya no busca rival' using errcode = '23514';
  end if;
  if new.team_id = m.home_team_id then
    raise exception 'No podés postularte a tu propio partido' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger match_applications_check before insert or update on match_applications
  for each row execute function check_match_application();

alter table match_applications enable row level security;

-- Quién se postuló es público (los equipos ya son públicos): así se ve cuántos quieren jugar
create policy "postulaciones de rival públicas" on match_applications for select using (true);
create policy "postular mi equipo" on match_applications for insert to authenticated
  with check (is_team_manager(team_id) and created_by = auth.uid() and status = 'pendiente');
-- Solo el equipo que publicó acepta o rechaza
create policy "elegir rival" on match_applications for update
  using (exists (select 1 from matches m where m.id = match_id and is_team_manager(m.home_team_id)))
  with check (exists (select 1 from matches m where m.id = match_id and is_team_manager(m.home_team_id)));
create policy "retirar postulación de rival" on match_applications for delete
  using (is_team_manager(team_id) and status = 'pendiente');

-- Antes cualquier capitán podía "tomar" un desafío abierto. Ahora se postula y elige el que publicó.
drop policy "gestionar partido" on matches;
create policy "gestionar partido" on matches for update
  using (can_manage_match(id))
  with check (can_manage_match(id) or is_team_manager(home_team_id));

-- Elegir rival de una sola vez: confirma el partido, acepta al elegido y rechaza al resto
create function choose_rival(p_match uuid, p_team uuid) returns void
language plpgsql security definer set search_path = public as $$
declare m matches;
begin
  select * into m from matches where id = p_match for update;
  if m.id is null or not is_team_manager(m.home_team_id) then
    raise exception 'No tenés permiso para hacer esto' using errcode = '42501';
  end if;
  if m.status <> 'abierto' or m.away_team_id is not null then
    raise exception 'Este partido ya tiene rival' using errcode = '23514';
  end if;
  if not exists (select 1 from match_applications where match_id = p_match and team_id = p_team and status = 'pendiente') then
    raise exception 'Ese equipo no está postulado' using errcode = '23514';
  end if;
  update matches set away_team_id = p_team, status = 'confirmado' where id = p_match;
  update match_applications set status = case when team_id = p_team then 'aceptada' else 'rechazada' end::application_status
    where match_id = p_match and status = 'pendiente';
end $$;
revoke execute on function choose_rival(uuid, uuid) from public, anon;
grant execute on function choose_rival(uuid, uuid) to authenticated;

-- Avisos: nueva postulación → capitán que publicó; respuesta → capitán del equipo postulado
create function on_match_application_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare m matches; home text; who text;
begin
  select * into m from matches where id = new.match_id;
  select name into home from teams where id = m.home_team_id;
  select name into who from teams where id = new.team_id;
  if tg_op = 'INSERT' then
    perform notify(team_captain(m.home_team_id), 'desafio', who || ' quiere jugar contra ' || home,
                   coalesce(new.message, to_char(m.starts_at at time zone 'America/Argentina/Jujuy', 'DD/MM HH24:MI') || ' hs'),
                   '/partidos/' || m.id);
  elsif old.status <> new.status and new.status in ('aceptada', 'rechazada') then
    perform notify(team_captain(new.team_id), 'desafio',
                   case when new.status = 'aceptada' then '¡' || home || ' los eligió de rival!'
                        else home || ' eligió otro rival' end,
                   to_char(m.starts_at at time zone 'America/Argentina/Jujuy', 'DD/MM HH24:MI') || ' hs',
                   '/partidos/' || m.id);
  end if;
  return new;
end $$;
create trigger match_applications_notify after insert or update on match_applications
  for each row execute function on_match_application_change();

-- El aviso "X aceptó el desafío" no corresponde cuando el que eligió fue el propio equipo que publicó
create or replace function on_match_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare home text; away text;
begin
  if new.kind <> 'amistoso' or new.away_team_id is null then return new; end if;
  if tg_op = 'UPDATE' and old.status = 'abierto' then return new; end if;
  select name into home from teams where id = new.home_team_id;
  select name into away from teams where id = new.away_team_id;
  if new.status = 'propuesto' and (tg_op = 'INSERT' or old.away_team_id is distinct from new.away_team_id) then
    perform notify(team_captain(new.away_team_id), 'desafio', home || ' los desafía',
                   to_char(new.starts_at at time zone 'America/Argentina/Jujuy', 'DD/MM HH24:MI') || ' hs',
                   '/partidos/' || new.id);
  elsif tg_op = 'UPDATE' and old.status <> new.status and new.status in ('confirmado', 'rechazado') then
    perform notify(team_captain(new.home_team_id), 'desafio',
                   away || case when new.status = 'confirmado' then ' aceptó el desafío' else ' rechazó el desafío' end,
                   null, '/partidos/' || new.id);
  end if;
  return new;
end $$;

alter publication supabase_realtime add table match_applications;


-- ===== seed.sql =====
-- =====================================================================
-- Ledesma Fútbol · Datos de ejemplo (generado por scripts/generate-seed.mts, no editar a mano)
-- 3 complejos, 7 canchas, 6 equipos, 30 jugadores, 1 torneo en curso + 1 con inscripción abierta,
-- amistosos, avisos de "Busco rival" con equipos postulados, reservas y avisos de "Me falta uno". Las fechas se calculan relativas al día en que se corre.
-- Cuentas de prueba: jugador1..30@ledesmafutbol.test, dueno1..3@ledesmafutbol.test, admin@ledesmafutbol.test
-- Contraseña de todas: ledesma2027
-- =====================================================================

begin;

-- Usuarios de auth (el trigger handle_new_user crea el perfil básico)
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'jugador1@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Matías Quispe"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', '{"sub":"a0000000-0000-4000-8000-000000000001","email":"jugador1@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'jugador2@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Franco Cruz"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000002', '{"sub":"a0000000-0000-4000-8000-000000000002","email":"jugador2@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'jugador3@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Diego Mamaní"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000003', '{"sub":"a0000000-0000-4000-8000-000000000003","email":"jugador3@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'jugador4@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Lucas Flores"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000004', '{"sub":"a0000000-0000-4000-8000-000000000004","email":"jugador4@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000005', 'authenticated', 'authenticated', 'jugador5@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Ramiro Vargas"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000005', '{"sub":"a0000000-0000-4000-8000-000000000005","email":"jugador5@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000006', 'authenticated', 'authenticated', 'jugador6@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Nicolás Tolaba"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000006', '{"sub":"a0000000-0000-4000-8000-000000000006","email":"jugador6@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000007', 'authenticated', 'authenticated', 'jugador7@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Sebastián Guanuco"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000007', 'a0000000-0000-4000-8000-000000000007', '{"sub":"a0000000-0000-4000-8000-000000000007","email":"jugador7@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000008', 'authenticated', 'authenticated', 'jugador8@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Julián Choque"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000008', 'a0000000-0000-4000-8000-000000000008', '{"sub":"a0000000-0000-4000-8000-000000000008","email":"jugador8@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000009', 'authenticated', 'authenticated', 'jugador9@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Agustín Sajama"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000009', 'a0000000-0000-4000-8000-000000000009', '{"sub":"a0000000-0000-4000-8000-000000000009","email":"jugador9@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000010', 'authenticated', 'authenticated', 'jugador10@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Emanuel Ríos"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000010', 'a0000000-0000-4000-8000-000000000010', '{"sub":"a0000000-0000-4000-8000-000000000010","email":"jugador10@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000011', 'authenticated', 'authenticated', 'jugador11@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Gonzalo Cardozo"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000011', 'a0000000-0000-4000-8000-000000000011', '{"sub":"a0000000-0000-4000-8000-000000000011","email":"jugador11@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000012', 'authenticated', 'authenticated', 'jugador12@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Brian Aramayo"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000012', 'a0000000-0000-4000-8000-000000000012', '{"sub":"a0000000-0000-4000-8000-000000000012","email":"jugador12@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000013', 'authenticated', 'authenticated', 'jugador13@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Facundo Liquín"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000013', 'a0000000-0000-4000-8000-000000000013', '{"sub":"a0000000-0000-4000-8000-000000000013","email":"jugador13@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000014', 'authenticated', 'authenticated', 'jugador14@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Ezequiel Copa"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000014', 'a0000000-0000-4000-8000-000000000014', '{"sub":"a0000000-0000-4000-8000-000000000014","email":"jugador14@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000015', 'authenticated', 'authenticated', 'jugador15@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Walter Zerpa"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000015', 'a0000000-0000-4000-8000-000000000015', '{"sub":"a0000000-0000-4000-8000-000000000015","email":"jugador15@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000016', 'authenticated', 'authenticated', 'jugador16@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Martín Gutiérrez"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000016', 'a0000000-0000-4000-8000-000000000016', '{"sub":"a0000000-0000-4000-8000-000000000016","email":"jugador16@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000017', 'authenticated', 'authenticated', 'jugador17@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Pablo Sosa"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000017', 'a0000000-0000-4000-8000-000000000017', '{"sub":"a0000000-0000-4000-8000-000000000017","email":"jugador17@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000018', 'authenticated', 'authenticated', 'jugador18@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Claudio Herrera"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000018', 'a0000000-0000-4000-8000-000000000018', '{"sub":"a0000000-0000-4000-8000-000000000018","email":"jugador18@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000019', 'authenticated', 'authenticated', 'jugador19@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Raúl Benítez"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000019', 'a0000000-0000-4000-8000-000000000019', '{"sub":"a0000000-0000-4000-8000-000000000019","email":"jugador19@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000020', 'authenticated', 'authenticated', 'jugador20@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Héctor Valdez"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000020', 'a0000000-0000-4000-8000-000000000020', '{"sub":"a0000000-0000-4000-8000-000000000020","email":"jugador20@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000021', 'authenticated', 'authenticated', 'jugador21@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Kevin Palacios"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000021', 'a0000000-0000-4000-8000-000000000021', '{"sub":"a0000000-0000-4000-8000-000000000021","email":"jugador21@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000022', 'authenticated', 'authenticated', 'jugador22@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Leandro Ortiz"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000022', 'a0000000-0000-4000-8000-000000000022', '{"sub":"a0000000-0000-4000-8000-000000000022","email":"jugador22@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000023', 'authenticated', 'authenticated', 'jugador23@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Maximiliano Ruiz"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000023', 'a0000000-0000-4000-8000-000000000023', '{"sub":"a0000000-0000-4000-8000-000000000023","email":"jugador23@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000024', 'authenticated', 'authenticated', 'jugador24@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Alan Puca"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000024', 'a0000000-0000-4000-8000-000000000024', '{"sub":"a0000000-0000-4000-8000-000000000024","email":"jugador24@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000025', 'authenticated', 'authenticated', 'jugador25@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Cristian Méndez"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000025', 'a0000000-0000-4000-8000-000000000025', '{"sub":"a0000000-0000-4000-8000-000000000025","email":"jugador25@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000026', 'authenticated', 'authenticated', 'jugador26@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Tomás Aguirre"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000026', 'a0000000-0000-4000-8000-000000000026', '{"sub":"a0000000-0000-4000-8000-000000000026","email":"jugador26@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000027', 'authenticated', 'authenticated', 'jugador27@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Iván Romero"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000027', 'a0000000-0000-4000-8000-000000000027', '{"sub":"a0000000-0000-4000-8000-000000000027","email":"jugador27@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000028', 'authenticated', 'authenticated', 'jugador28@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Joaquín Medina"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000028', 'a0000000-0000-4000-8000-000000000028', '{"sub":"a0000000-0000-4000-8000-000000000028","email":"jugador28@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000029', 'authenticated', 'authenticated', 'jugador29@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Santiago Paz"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000029', 'a0000000-0000-4000-8000-000000000029', '{"sub":"a0000000-0000-4000-8000-000000000029","email":"jugador29@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000030', 'authenticated', 'authenticated', 'jugador30@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Rodrigo Ibarra"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000030', 'a0000000-0000-4000-8000-000000000030', '{"sub":"a0000000-0000-4000-8000-000000000030","email":"jugador30@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000031', 'authenticated', 'authenticated', 'dueno1@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Jorge Arce"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000031', 'a0000000-0000-4000-8000-000000000031', '{"sub":"a0000000-0000-4000-8000-000000000031","email":"dueno1@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000032', 'authenticated', 'authenticated', 'dueno2@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Mónica Tejerina"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000032', 'a0000000-0000-4000-8000-000000000032', '{"sub":"a0000000-0000-4000-8000-000000000032","email":"dueno2@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000033', 'authenticated', 'authenticated', 'dueno3@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Ricardo Burgos"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000033', 'a0000000-0000-4000-8000-000000000033', '{"sub":"a0000000-0000-4000-8000-000000000033","email":"dueno3@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000034', 'authenticated', 'authenticated', 'admin@ledesmafutbol.test', crypt('ledesma2027', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Admin Ledesma Fútbol"}'::jsonb, now(), now(), '', '', '', '')
on conflict (id) do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a0000000-0000-4000-8000-000000000034', 'a0000000-0000-4000-8000-000000000034', '{"sub":"a0000000-0000-4000-8000-000000000034","email":"admin@ledesmafutbol.test"}'::jsonb, 'email', now(), now(), now())
on conflict do nothing;

insert into profiles (id, full_name, nickname, birth_date, position, foot, level, zone, avatar_url, whatsapp, show_whatsapp, is_available, availability, is_admin) values
  ('a0000000-0000-4000-8000-000000000001', 'Matías Quispe', 'Mati', '1998-02-15', 'arquero', 'derecho', 'avanzado', 'Barrio Ledesma', null, '5493886400000', true, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000002', 'Franco Cruz', 'Pela', '1995-05-15', 'defensor', 'derecho', 'intermedio', 'Barrio Ledesma', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000003', 'Diego Mamaní', 'Chino', '2000-09-15', 'mediocampista', 'izquierdo', 'avanzado', 'Barrio Ledesma', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000004', 'Lucas Flores', 'Lucho', '2002-07-15', 'delantero', 'derecho', 'avanzado', 'Centro', null, '5493886400003', true, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000005', 'Ramiro Vargas', 'Rami', '2004-05-15', 'delantero', 'derecho', 'intermedio', 'Centro', null, null, false, true, '[{"day":2,"from":"20:00","to":"23:00"},{"day":4,"from":"21:00","to":"00:00"},{"day":6,"from":"17:00","to":"21:00"}]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000006', 'Nicolás Tolaba', 'Nico', '1993-07-15', 'arquero', 'derecho', 'intermedio', 'La Loma', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000007', 'Sebastián Guanuco', 'Seba', '1997-03-15', 'defensor', 'derecho', 'avanzado', 'La Loma', null, '5493886400006', true, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000008', 'Julián Choque', 'Juli', '1999-01-15', 'mediocampista', 'ambos', 'intermedio', 'La Loma', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000009', 'Agustín Sajama', 'Agus', '2003-06-15', 'delantero', 'izquierdo', 'avanzado', 'La Loma', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000010', 'Emanuel Ríos', 'Ema', '1991-09-15', 'mediocampista', 'derecho', 'principiante', 'La Loma', null, '5493886400009', true, true, '[{"day":2,"from":"20:00","to":"23:00"},{"day":4,"from":"21:00","to":"00:00"},{"day":6,"from":"17:00","to":"21:00"}]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000011', 'Gonzalo Cardozo', 'Gonza', '1996-04-15', 'arquero', 'derecho', 'avanzado', 'Calilegua', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000012', 'Brian Aramayo', 'Bri', '2001-08-15', 'defensor', 'derecho', 'intermedio', 'Calilegua', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000013', 'Facundo Liquín', 'Facu', '1998-02-15', 'mediocampista', 'derecho', 'avanzado', 'Calilegua', null, '5493886400012', true, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000014', 'Ezequiel Copa', 'Eze', '2005-04-15', 'delantero', 'izquierdo', 'intermedio', 'Calilegua', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000015', 'Walter Zerpa', 'Tano', '1988-03-15', 'defensor', 'derecho', 'principiante', 'Calilegua', null, null, false, true, '[{"day":2,"from":"20:00","to":"23:00"},{"day":4,"from":"21:00","to":"00:00"},{"day":6,"from":"17:00","to":"21:00"}]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000016', 'Martín Gutiérrez', 'Tincho', '1985-06-15', 'arquero', 'derecho', 'intermedio', 'Barrio Jardín', null, '5493886400015', true, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000017', 'Pablo Sosa', 'Pablito', '1982-09-15', 'defensor', 'derecho', 'intermedio', 'Barrio Jardín', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000018', 'Claudio Herrera', 'Cacho', '1987-04-15', 'mediocampista', 'derecho', 'avanzado', 'Barrio Jardín', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000019', 'Raúl Benítez', 'Rulo', '1984-07-15', 'delantero', 'ambos', 'intermedio', 'Barrio Jardín', null, '5493886400018', true, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000020', 'Héctor Valdez', 'Toto', '1980-02-15', 'mediocampista', 'izquierdo', 'principiante', 'Barrio Jardín', null, null, false, true, '[{"day":2,"from":"20:00","to":"23:00"},{"day":4,"from":"21:00","to":"00:00"},{"day":6,"from":"17:00","to":"21:00"}]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000021', 'Kevin Palacios', 'Kevo', '2007-02-15', 'arquero', 'derecho', 'principiante', 'Fraile Pintado', null, null, false, true, '[{"day":2,"from":"20:00","to":"23:00"},{"day":4,"from":"21:00","to":"00:00"},{"day":6,"from":"17:00","to":"21:00"}]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000022', 'Leandro Ortiz', 'Lean', '1999-01-15', 'defensor', 'derecho', 'avanzado', 'Fraile Pintado', null, '5493886400021', true, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000023', 'Maximiliano Ruiz', 'Maxi', '2002-07-15', 'mediocampista', 'derecho', 'intermedio', 'Fraile Pintado', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000024', 'Alan Puca', 'Alan', '2006-03-15', 'delantero', 'derecho', 'avanzado', 'Fraile Pintado', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000025', 'Cristian Méndez', 'Cris', '1994-06-15', 'defensor', 'izquierdo', 'intermedio', 'Fraile Pintado', null, '5493886400024', true, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000026', 'Tomás Aguirre', 'Tomi', '2000-09-15', 'arquero', 'derecho', 'avanzado', 'Centro', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000027', 'Iván Romero', 'Ivo', '1997-03-15', 'defensor', 'derecho', 'intermedio', 'Centro', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000028', 'Joaquín Medina', 'Joaco', '2001-08-15', 'mediocampista', 'derecho', 'avanzado', 'Centro', null, '5493886400027', true, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000029', 'Santiago Paz', 'Santi', '2003-06-15', 'delantero', 'izquierdo', 'intermedio', 'Barrio San Martín', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000030', 'Rodrigo Ibarra', 'Rodri', '1996-04-15', 'mediocampista', 'derecho', 'principiante', 'Barrio San Martín', null, null, false, true, '[{"day":2,"from":"20:00","to":"23:00"},{"day":4,"from":"21:00","to":"00:00"},{"day":6,"from":"17:00","to":"21:00"}]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000031', 'Jorge Arce', 'Jorge', null, null, null, null, 'Barrio Ledesma', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000032', 'Mónica Tejerina', 'Moni', null, null, null, null, 'La Loma', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000033', 'Ricardo Burgos', 'Richard', null, null, null, null, 'Calilegua', null, null, false, false, '[]'::jsonb, false),
  ('a0000000-0000-4000-8000-000000000034', 'Admin Ledesma Fútbol', 'Admin', null, null, null, null, 'Centro', null, null, false, false, '[]'::jsonb, true)
on conflict (id) do update set full_name = excluded.full_name, nickname = excluded.nickname, birth_date = excluded.birth_date, position = excluded.position, foot = excluded.foot, level = excluded.level, zone = excluded.zone, avatar_url = excluded.avatar_url, whatsapp = excluded.whatsapp, show_whatsapp = excluded.show_whatsapp, is_available = excluded.is_available, availability = excluded.availability, is_admin = excluded.is_admin;

insert into teams (id, name, slug, color_primary, color_secondary, neighborhood, category, modality, crest_url, description, captain_id, invite_code) values
  ('b0000000-0000-4000-8000-000000000001', 'Los Cañeros', 'los-caneros', '#121212', '#D4A63A', 'Barrio Ledesma', 'libre', 'f5', null, 'Equipo de fútbol 5 de Barrio Ledesma. Jugamos para divertirnos y competir.', 'a0000000-0000-4000-8000-000000000002', 'invloscanero'),
  ('b0000000-0000-4000-8000-000000000002', 'Deportivo La Loma', 'deportivo-la-loma', '#1B3A6B', '#FFFFFF', 'La Loma', 'libre', 'f5', null, 'Equipo de fútbol 5 de La Loma. Jugamos para divertirnos y competir.', 'a0000000-0000-4000-8000-000000000007', 'invdeportivo'),
  ('b0000000-0000-4000-8000-000000000003', 'Yungas FC', 'yungas-fc', '#1E5631', '#F8F4E8', 'Calilegua', 'libre', 'f5', null, 'Equipo de fútbol 5 de Calilegua. Jugamos para divertirnos y competir.', 'a0000000-0000-4000-8000-000000000012', 'invyungasfc'),
  ('b0000000-0000-4000-8000-000000000004', 'Unión Jardín', 'union-jardin', '#7A1F1F', '#FFFFFF', 'Barrio Jardín', 'mas30', 'f5', null, 'Equipo de fútbol 5 de Barrio Jardín. Jugamos para divertirnos y competir.', 'a0000000-0000-4000-8000-000000000017', 'invunionjard'),
  ('b0000000-0000-4000-8000-000000000005', 'Real Fraile', 'real-fraile', '#5B2C83', '#E6CF94', 'Fraile Pintado', 'libre', 'f5', null, 'Equipo de fútbol 5 de Fraile Pintado. Jugamos para divertirnos y competir.', 'a0000000-0000-4000-8000-000000000022', 'invrealfrail'),
  ('b0000000-0000-4000-8000-000000000006', 'Sportivo Centro', 'sportivo-centro', '#C9A227', '#121212', 'Centro', 'libre', 'f5', null, 'Equipo de fútbol 5 de Centro. Jugamos para divertirnos y competir.', 'a0000000-0000-4000-8000-000000000027', 'invsportivoc')
on conflict do nothing;

insert into team_members (team_id, player_id, role, status, shirt_number) values
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'jugador', 'activo', 1),
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002', 'capitan', 'activo', 2),
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000003', 'delegado', 'activo', 8),
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000004', 'jugador', 'activo', 9),
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000005', 'jugador', 'activo', 10),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000006', 'jugador', 'activo', 1),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', 'capitan', 'activo', 2),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000008', 'delegado', 'activo', 8),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000009', 'jugador', 'activo', 9),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000010', 'jugador', 'activo', 10),
  ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000011', 'jugador', 'activo', 1),
  ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000012', 'capitan', 'activo', 2),
  ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000013', 'delegado', 'activo', 8),
  ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000014', 'jugador', 'activo', 9),
  ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000015', 'jugador', 'activo', 10),
  ('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000016', 'jugador', 'activo', 1),
  ('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000017', 'capitan', 'activo', 2),
  ('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000018', 'delegado', 'activo', 8),
  ('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000019', 'jugador', 'activo', 9),
  ('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000020', 'jugador', 'activo', 10),
  ('b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000021', 'jugador', 'activo', 1),
  ('b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000022', 'capitan', 'activo', 2),
  ('b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000023', 'delegado', 'activo', 8),
  ('b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000024', 'jugador', 'activo', 9),
  ('b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000025', 'jugador', 'activo', 10),
  ('b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000026', 'jugador', 'activo', 1),
  ('b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000027', 'capitan', 'activo', 2),
  ('b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000028', 'delegado', 'activo', 8),
  ('b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000029', 'jugador', 'activo', 9),
  ('b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000030', 'jugador', 'activo', 10)
on conflict (team_id, player_id) do update set role = excluded.role, status = excluded.status, shirt_number = excluded.shirt_number;

insert into complexes (id, owner_id, name, slug, address, neighborhood, lat, lng, whatsapp, description, photos, services, opens_at, closes_at, deposit_amount, is_featured) values
  ('c0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000031', 'Complejo El Ingenio', 'complejo-el-ingenio', 'Av. Libertad 1450, Libertador Gral. San Martín', 'Barrio Ledesma', -23.8085, -64.7905, '5493886000001', 'El complejo más completo de Ledesma: 3 canchas de sintético, vestuarios con agua caliente y buffet.', '{}'::text[], array['vestuarios','estacionamiento','buffet','iluminacion','parrilla']::text[], '14:00:00', '01:00:00', 5000, true),
  ('c0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000032', 'La Loma Fútbol 5', 'la-loma-futbol-5', 'Calle Jujuy 320, La Loma', 'La Loma', -23.8021, -64.7842, '5493886000002', 'Canchas techadas para jugar llueva o truene. Ideal para la noche.', '{}'::text[], array['vestuarios','buffet','iluminacion']::text[], '16:00:00', '00:00:00', 0, true),
  ('c0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000033', 'Complejo Yungas', 'complejo-yungas', 'Ruta 34 km 1.240, Calilegua', 'Calilegua', -23.7745, -64.7701, '5493886000003', 'Césped natural para fútbol 11 y sintético para fútbol 7, rodeado de verde.', '{}'::text[], array['vestuarios','estacionamiento','parrilla','iluminacion']::text[], '09:00:00', '23:00:00', 10000, false)
on conflict do nothing;

insert into fields (id, complex_id, name, modality, surface, is_covered, price_per_hour, price_night, price_weekend, night_from, is_active) values
  ('d0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 'Cancha 1 · Fútbol 5', 'f5', 'sintetico', false, 28000, 34000, 36000, '20:00:00', true),
  ('d0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000001', 'Cancha 2 · Fútbol 5', 'f5', 'sintetico', false, 28000, 34000, 36000, '20:00:00', true),
  ('d0000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000001', 'Cancha 3 · Fútbol 7', 'f7', 'sintetico', false, 42000, 50000, 52000, '20:00:00', true),
  ('d0000000-0000-4000-8000-000000000004', 'c0000000-0000-4000-8000-000000000002', 'Cancha Techada A', 'f5', 'sintetico', true, 30000, 36000, null, '20:00:00', true),
  ('d0000000-0000-4000-8000-000000000005', 'c0000000-0000-4000-8000-000000000002', 'Cancha Techada B', 'f5', 'sintetico', true, 30000, 36000, null, '20:00:00', true),
  ('d0000000-0000-4000-8000-000000000006', 'c0000000-0000-4000-8000-000000000003', 'Cancha Fútbol 7', 'f7', 'sintetico', false, 38000, 45000, 45000, '20:00:00', true),
  ('d0000000-0000-4000-8000-000000000007', 'c0000000-0000-4000-8000-000000000003', 'Cancha Fútbol 11', 'f11', 'natural', false, 90000, 110000, 110000, '20:00:00', true)
on conflict do nothing;

insert into field_blocks (id, field_id, starts_at, ends_at, reason) values
  ('60000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000001', ((((now() at time zone 'America/Argentina/Jujuy')::date + 1) + time '17:00') at time zone 'America/Argentina/Jujuy'), ((((now() at time zone 'America/Argentina/Jujuy')::date + 1) + time '19:00') at time zone 'America/Argentina/Jujuy'), 'Escuelita infantil'),
  ('60000000-0000-4000-8000-000000000002', 'd0000000-0000-4000-8000-000000000007', ((((now() at time zone 'America/Argentina/Jujuy')::date + 2) + time '09:00') at time zone 'America/Argentina/Jujuy'), ((((now() at time zone 'America/Argentina/Jujuy')::date + 2) + time '13:00') at time zone 'America/Argentina/Jujuy'), 'Mantenimiento del césped')
on conflict do nothing;

insert into tournaments (id, name, slug, organizer_id, complex_id, modality, category, format, max_teams, entry_fee, starts_on, ends_on, rules, status, points_win, points_draw) values
  ('e0000000-0000-4000-8000-000000000001', 'Copa Ledesma de Verano', 'copa-ledesma-verano', 'a0000000-0000-4000-8000-000000000031', 'c0000000-0000-4000-8000-000000000001', 'f5', 'libre', 'liga', 6, 60000, ((now() at time zone 'America/Argentina/Jujuy')::date + -21), ((now() at time zone 'America/Argentina/Jujuy')::date + 14), 'Partidos de 2 tiempos de 25 minutos.
Victoria 3 puntos, empate 1.
Tarjeta roja = 1 fecha de suspensión.
Tolerancia de 10 minutos para presentarse.', 'en_curso', 3, 1),
  ('e0000000-0000-4000-8000-000000000002', 'Torneo Nocturno +30', 'torneo-nocturno-mas30', 'a0000000-0000-4000-8000-000000000032', 'c0000000-0000-4000-8000-000000000002', 'f5', 'mas30', 'eliminacion', 8, 45000, ((now() at time zone 'America/Argentina/Jujuy')::date + 20), null, 'Eliminación directa. Empate: penales.', 'inscripcion', 3, 1)
on conflict do nothing;

insert into tournament_teams (tournament_id, team_id, status, group_name, paid) values
  ('e0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'aceptado', null, true),
  ('e0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000002', 'aceptado', null, true),
  ('e0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000003', 'aceptado', null, true),
  ('e0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000004', 'aceptado', null, true),
  ('e0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000005', 'aceptado', null, true),
  ('e0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000006', 'aceptado', null, true),
  ('e0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000004', 'aceptado', null, false)
on conflict do nothing;

insert into matches (id, kind, status, home_team_id, away_team_id, starts_at, modality, field_id, venue_text, tournament_id, round, group_name, home_score, away_score, created_by, notes) values
  ('f0000000-0000-4000-8000-000000000001', 'torneo', 'jugado', 'b0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000006', ((((now() at time zone 'America/Argentina/Jujuy')::date + -20) + time '20:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000001', null, 'e0000000-0000-4000-8000-000000000001', 1, null, 4, 2, 'a0000000-0000-4000-8000-000000000031', null),
  ('f0000000-0000-4000-8000-000000000002', 'torneo', 'jugado', 'b0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000005', ((((now() at time zone 'America/Argentina/Jujuy')::date + -20) + time '21:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000002', null, 'e0000000-0000-4000-8000-000000000001', 1, null, 3, 3, 'a0000000-0000-4000-8000-000000000031', null),
  ('f0000000-0000-4000-8000-000000000003', 'torneo', 'jugado', 'b0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000004', ((((now() at time zone 'America/Argentina/Jujuy')::date + -20) + time '22:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000001', null, 'e0000000-0000-4000-8000-000000000001', 1, null, 2, 1, 'a0000000-0000-4000-8000-000000000031', null),
  ('f0000000-0000-4000-8000-000000000004', 'torneo', 'jugado', 'b0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000004', ((((now() at time zone 'America/Argentina/Jujuy')::date + -13) + time '20:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000001', null, 'e0000000-0000-4000-8000-000000000001', 2, null, 1, 5, 'a0000000-0000-4000-8000-000000000031', null),
  ('f0000000-0000-4000-8000-000000000005', 'torneo', 'jugado', 'b0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000003', ((((now() at time zone 'America/Argentina/Jujuy')::date + -13) + time '21:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000002', null, 'e0000000-0000-4000-8000-000000000001', 2, null, 2, 0, 'a0000000-0000-4000-8000-000000000031', null),
  ('f0000000-0000-4000-8000-000000000006', 'torneo', 'jugado', 'b0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000002', ((((now() at time zone 'America/Argentina/Jujuy')::date + -13) + time '22:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000001', null, 'e0000000-0000-4000-8000-000000000001', 2, null, 3, 2, 'a0000000-0000-4000-8000-000000000031', null),
  ('f0000000-0000-4000-8000-000000000007', 'torneo', 'jugado', 'b0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000006', ((((now() at time zone 'America/Argentina/Jujuy')::date + -6) + time '20:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000001', null, 'e0000000-0000-4000-8000-000000000001', 3, null, 2, 2, 'a0000000-0000-4000-8000-000000000031', null),
  ('f0000000-0000-4000-8000-000000000008', 'torneo', 'jugado', 'b0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000001', ((((now() at time zone 'America/Argentina/Jujuy')::date + -6) + time '21:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000002', null, 'e0000000-0000-4000-8000-000000000001', 3, null, 1, 3, 'a0000000-0000-4000-8000-000000000031', null),
  ('f0000000-0000-4000-8000-000000000009', 'torneo', 'jugado', 'b0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000005', ((((now() at time zone 'America/Argentina/Jujuy')::date + -6) + time '22:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000001', null, 'e0000000-0000-4000-8000-000000000001', 3, null, 4, 1, 'a0000000-0000-4000-8000-000000000031', null),
  ('f0000000-0000-4000-8000-000000000010', 'torneo', 'confirmado', 'b0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000005', ((((now() at time zone 'America/Argentina/Jujuy')::date + 1) + time '20:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000001', null, 'e0000000-0000-4000-8000-000000000001', 4, null, null, null, 'a0000000-0000-4000-8000-000000000031', null),
  ('f0000000-0000-4000-8000-000000000011', 'torneo', 'confirmado', 'b0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000004', ((((now() at time zone 'America/Argentina/Jujuy')::date + 1) + time '21:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000002', null, 'e0000000-0000-4000-8000-000000000001', 4, null, null, null, 'a0000000-0000-4000-8000-000000000031', null),
  ('f0000000-0000-4000-8000-000000000012', 'torneo', 'confirmado', 'b0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000003', ((((now() at time zone 'America/Argentina/Jujuy')::date + 1) + time '22:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000001', null, 'e0000000-0000-4000-8000-000000000001', 4, null, null, null, 'a0000000-0000-4000-8000-000000000031', null),
  ('f0000000-0000-4000-8000-000000000013', 'torneo', 'confirmado', 'b0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000006', ((((now() at time zone 'America/Argentina/Jujuy')::date + 8) + time '20:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000001', null, 'e0000000-0000-4000-8000-000000000001', 5, null, null, null, 'a0000000-0000-4000-8000-000000000031', null),
  ('f0000000-0000-4000-8000-000000000014', 'torneo', 'confirmado', 'b0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000002', ((((now() at time zone 'America/Argentina/Jujuy')::date + 8) + time '21:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000002', null, 'e0000000-0000-4000-8000-000000000001', 5, null, null, null, 'a0000000-0000-4000-8000-000000000031', null),
  ('f0000000-0000-4000-8000-000000000015', 'torneo', 'confirmado', 'b0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000001', ((((now() at time zone 'America/Argentina/Jujuy')::date + 8) + time '22:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000001', null, 'e0000000-0000-4000-8000-000000000001', 5, null, null, null, 'a0000000-0000-4000-8000-000000000031', null),
  ('f0000000-0000-4000-8000-000000000101', 'amistoso', 'confirmado', 'b0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000003', ((((now() at time zone 'America/Argentina/Jujuy')::date + 2) + time '21:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000004', null, null, null, null, null, null, 'a0000000-0000-4000-8000-000000000002', null),
  ('f0000000-0000-4000-8000-000000000102', 'amistoso', 'confirmado', 'b0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000006', ((((now() at time zone 'America/Argentina/Jujuy')::date + 3) + time '20:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000002', null, null, null, null, null, null, 'a0000000-0000-4000-8000-000000000017', null),
  ('f0000000-0000-4000-8000-000000000103', 'amistoso', 'propuesto', 'b0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000005', ((((now() at time zone 'America/Argentina/Jujuy')::date + 5) + time '22:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000005', null, null, null, null, null, null, 'a0000000-0000-4000-8000-000000000007', null),
  ('f0000000-0000-4000-8000-000000000104', 'amistoso', 'abierto', 'b0000000-0000-4000-8000-000000000006', null, ((((now() at time zone 'America/Argentina/Jujuy')::date + 6) + time '19:00') at time zone 'America/Argentina/Jujuy'), 'f5', null, 'Cancha a definir en Libertador', null, null, null, null, null, 'a0000000-0000-4000-8000-000000000027', 'Buscamos rival de nivel intermedio. La cancha se paga a medias.'),
  ('f0000000-0000-4000-8000-000000000106', 'amistoso', 'abierto', 'b0000000-0000-4000-8000-000000000005', null, ((((now() at time zone 'America/Argentina/Jujuy')::date + 4) + time '22:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000001', null, null, null, null, null, null, 'a0000000-0000-4000-8000-000000000022', 'Tenemos la cancha en El Ingenio. Buscamos rival tranqui, +30, para un partido con tercer tiempo.'),
  ('f0000000-0000-4000-8000-000000000105', 'amistoso', 'jugado', 'b0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000002', ((((now() at time zone 'America/Argentina/Jujuy')::date + -4) + time '21:00') at time zone 'America/Argentina/Jujuy'), 'f5', 'd0000000-0000-4000-8000-000000000006', null, null, null, null, 3, 3, 'a0000000-0000-4000-8000-000000000012', null)
on conflict do nothing;

insert into match_players (match_id, team_id, player_id) values
  ('f0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001'),
  ('f0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002'),
  ('f0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000003'),
  ('f0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000004'),
  ('f0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000005'),
  ('f0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000026'),
  ('f0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000027'),
  ('f0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000028'),
  ('f0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000029'),
  ('f0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000030'),
  ('f0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000006'),
  ('f0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007'),
  ('f0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000008'),
  ('f0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000009'),
  ('f0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000010'),
  ('f0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000021'),
  ('f0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000022'),
  ('f0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000023'),
  ('f0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000024'),
  ('f0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000025'),
  ('f0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000011'),
  ('f0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000012'),
  ('f0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000013'),
  ('f0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000014'),
  ('f0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000015'),
  ('f0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000016'),
  ('f0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000017'),
  ('f0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000018'),
  ('f0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000019'),
  ('f0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000020'),
  ('f0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000026'),
  ('f0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000027'),
  ('f0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000028'),
  ('f0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000029'),
  ('f0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000030'),
  ('f0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000016'),
  ('f0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000017'),
  ('f0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000018'),
  ('f0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000019'),
  ('f0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000020'),
  ('f0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000021'),
  ('f0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000022'),
  ('f0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000023'),
  ('f0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000024'),
  ('f0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000025'),
  ('f0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000011'),
  ('f0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000012'),
  ('f0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000013'),
  ('f0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000014'),
  ('f0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000015'),
  ('f0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001'),
  ('f0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002'),
  ('f0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000003'),
  ('f0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000004'),
  ('f0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000005'),
  ('f0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000006'),
  ('f0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007'),
  ('f0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000008'),
  ('f0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000009'),
  ('f0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000010'),
  ('f0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000006'),
  ('f0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007'),
  ('f0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000008'),
  ('f0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000009'),
  ('f0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000010'),
  ('f0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000026'),
  ('f0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000027'),
  ('f0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000028'),
  ('f0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000029'),
  ('f0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000030'),
  ('f0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000011'),
  ('f0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000012'),
  ('f0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000013'),
  ('f0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000014'),
  ('f0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000015'),
  ('f0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001'),
  ('f0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002'),
  ('f0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000003'),
  ('f0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000004'),
  ('f0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000005'),
  ('f0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000016'),
  ('f0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000017'),
  ('f0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000018'),
  ('f0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000019'),
  ('f0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000020'),
  ('f0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000021'),
  ('f0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000022'),
  ('f0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000023'),
  ('f0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000024'),
  ('f0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000025')
on conflict do nothing;

insert into match_goals (id, match_id, team_id, player_id, assist_player_id, minute, own_goal) values
  ('40000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000003', 4, false),
  ('40000000-0000-4000-8000-000000000002', 'f0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000004', 13, false),
  ('40000000-0000-4000-8000-000000000003', 'f0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000005', 22, false),
  ('40000000-0000-4000-8000-000000000004', 'f0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000002', 31, false),
  ('40000000-0000-4000-8000-000000000005', 'f0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000029', 'a0000000-0000-4000-8000-000000000028', 4, false),
  ('40000000-0000-4000-8000-000000000006', 'f0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000030', 'a0000000-0000-4000-8000-000000000029', 13, false),
  ('40000000-0000-4000-8000-000000000007', 'f0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000010', 'a0000000-0000-4000-8000-000000000008', 5, false),
  ('40000000-0000-4000-8000-000000000008', 'f0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000008', 'a0000000-0000-4000-8000-000000000009', 14, false),
  ('40000000-0000-4000-8000-000000000009', 'f0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000009', 'a0000000-0000-4000-8000-000000000010', 23, false),
  ('40000000-0000-4000-8000-000000000010', 'f0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000025', 'a0000000-0000-4000-8000-000000000023', 5, false),
  ('40000000-0000-4000-8000-000000000011', 'f0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000023', 'a0000000-0000-4000-8000-000000000024', 14, false),
  ('40000000-0000-4000-8000-000000000012', 'f0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000024', 'a0000000-0000-4000-8000-000000000025', 23, false),
  ('40000000-0000-4000-8000-000000000013', 'f0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000013', null, 6, false),
  ('40000000-0000-4000-8000-000000000014', 'f0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000014', null, 15, false),
  ('40000000-0000-4000-8000-000000000015', 'f0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000018', null, 6, false),
  ('40000000-0000-4000-8000-000000000016', 'f0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000030', 'a0000000-0000-4000-8000-000000000029', 4, false),
  ('40000000-0000-4000-8000-000000000017', 'f0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000020', 'a0000000-0000-4000-8000-000000000019', 4, false),
  ('40000000-0000-4000-8000-000000000018', 'f0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000018', 'a0000000-0000-4000-8000-000000000020', 13, false),
  ('40000000-0000-4000-8000-000000000019', 'f0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000019', 'a0000000-0000-4000-8000-000000000017', 22, false),
  ('40000000-0000-4000-8000-000000000020', 'f0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000019', 'a0000000-0000-4000-8000-000000000018', 31, false),
  ('40000000-0000-4000-8000-000000000021', 'f0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000020', 'a0000000-0000-4000-8000-000000000019', 40, false),
  ('40000000-0000-4000-8000-000000000022', 'f0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000023', 'a0000000-0000-4000-8000-000000000024', 5, false),
  ('40000000-0000-4000-8000-000000000023', 'f0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000024', 'a0000000-0000-4000-8000-000000000025', 14, false),
  ('40000000-0000-4000-8000-000000000024', 'f0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000004', null, 6, false),
  ('40000000-0000-4000-8000-000000000025', 'f0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000005', 15, false),
  ('40000000-0000-4000-8000-000000000026', 'f0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000002', 24, false),
  ('40000000-0000-4000-8000-000000000027', 'f0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000009', null, 6, false),
  ('40000000-0000-4000-8000-000000000028', 'f0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000009', 'a0000000-0000-4000-8000-000000000010', 15, false),
  ('40000000-0000-4000-8000-000000000029', 'f0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000008', 'a0000000-0000-4000-8000-000000000010', 4, false),
  ('40000000-0000-4000-8000-000000000030', 'f0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000009', 'a0000000-0000-4000-8000-000000000007', 13, false),
  ('40000000-0000-4000-8000-000000000031', 'f0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000028', 'a0000000-0000-4000-8000-000000000030', 4, false),
  ('40000000-0000-4000-8000-000000000032', 'f0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000029', 'a0000000-0000-4000-8000-000000000027', 13, false),
  ('40000000-0000-4000-8000-000000000033', 'f0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000014', 'a0000000-0000-4000-8000-000000000015', 5, false),
  ('40000000-0000-4000-8000-000000000034', 'f0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000005', 5, false),
  ('40000000-0000-4000-8000-000000000035', 'f0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000002', 14, false),
  ('40000000-0000-4000-8000-000000000036', 'f0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000003', 23, false),
  ('40000000-0000-4000-8000-000000000037', 'f0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000019', 'a0000000-0000-4000-8000-000000000020', 6, false),
  ('40000000-0000-4000-8000-000000000038', 'f0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000020', 'a0000000-0000-4000-8000-000000000017', 15, false),
  ('40000000-0000-4000-8000-000000000039', 'f0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000018', null, 24, false),
  ('40000000-0000-4000-8000-000000000040', 'f0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000019', null, 33, false),
  ('40000000-0000-4000-8000-000000000041', 'f0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000024', 'a0000000-0000-4000-8000-000000000025', 6, false)
on conflict do nothing;

insert into match_cards (id, match_id, team_id, player_id, color, minute) values
  ('50000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', 'amarilla', 12),
  ('50000000-0000-4000-8000-000000000002', 'f0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000027', 'roja', 38),
  ('50000000-0000-4000-8000-000000000003', 'f0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000022', 'amarilla', 20),
  ('50000000-0000-4000-8000-000000000004', 'f0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000017', 'amarilla', 31)
on conflict do nothing;

insert into bookings (id, field_id, user_id, starts_at, ends_at, status, price, is_paid, deposit_amount, payment_status, mp_preference_id, mp_payment_id, match_id, contact_name, notes) values
  ('20000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000002', ((((now() at time zone 'America/Argentina/Jujuy')::date + 2) + time '21:00') at time zone 'America/Argentina/Jujuy'), ((((now() at time zone 'America/Argentina/Jujuy')::date + 2) + time '22:00') at time zone 'America/Argentina/Jujuy'), 'confirmada', 36000, false, 0, 'sin_pago', null, null, 'f0000000-0000-4000-8000-000000000101', null, null),
  ('20000000-0000-4000-8000-000000000002', 'd0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000017', ((((now() at time zone 'America/Argentina/Jujuy')::date + 3) + time '20:00') at time zone 'America/Argentina/Jujuy'), ((((now() at time zone 'America/Argentina/Jujuy')::date + 3) + time '21:00') at time zone 'America/Argentina/Jujuy'), 'confirmada', 34000, true, 0, 'sin_pago', null, null, 'f0000000-0000-4000-8000-000000000102', null, null),
  ('20000000-0000-4000-8000-000000000003', 'd0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000007', ((((now() at time zone 'America/Argentina/Jujuy')::date + 5) + time '22:00') at time zone 'America/Argentina/Jujuy'), ((((now() at time zone 'America/Argentina/Jujuy')::date + 5) + time '23:00') at time zone 'America/Argentina/Jujuy'), 'pendiente', 36000, false, 0, 'sin_pago', null, null, 'f0000000-0000-4000-8000-000000000103', null, null),
  ('20000000-0000-4000-8000-000000000004', 'd0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000027', ((((now() at time zone 'America/Argentina/Jujuy')::date + 0) + time '21:00') at time zone 'America/Argentina/Jujuy'), ((((now() at time zone 'America/Argentina/Jujuy')::date + 0) + time '22:00') at time zone 'America/Argentina/Jujuy'), 'confirmada', 34000, true, 0, 'sin_pago', null, null, null, null, null),
  ('20000000-0000-4000-8000-000000000005', 'd0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000012', ((((now() at time zone 'America/Argentina/Jujuy')::date + 0) + time '22:00') at time zone 'America/Argentina/Jujuy'), ((((now() at time zone 'America/Argentina/Jujuy')::date + 0) + time '23:00') at time zone 'America/Argentina/Jujuy'), 'pendiente', 34000, false, 0, 'sin_pago', null, null, null, null, null),
  ('20000000-0000-4000-8000-000000000006', 'd0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000022', ((((now() at time zone 'America/Argentina/Jujuy')::date + 1) + time '20:00') at time zone 'America/Argentina/Jujuy'), ((((now() at time zone 'America/Argentina/Jujuy')::date + 1) + time '21:00') at time zone 'America/Argentina/Jujuy'), 'confirmada', 50000, false, 0, 'sin_pago', null, null, null, null, null),
  ('20000000-0000-4000-8000-000000000007', 'd0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000013', ((((now() at time zone 'America/Argentina/Jujuy')::date + 1) + time '18:00') at time zone 'America/Argentina/Jujuy'), ((((now() at time zone 'America/Argentina/Jujuy')::date + 1) + time '19:00') at time zone 'America/Argentina/Jujuy'), 'pendiente', 38000, false, 0, 'sin_pago', null, null, null, null, null),
  ('20000000-0000-4000-8000-000000000008', 'd0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000009', ((((now() at time zone 'America/Argentina/Jujuy')::date + 0) + time '20:00') at time zone 'America/Argentina/Jujuy'), ((((now() at time zone 'America/Argentina/Jujuy')::date + 0) + time '21:00') at time zone 'America/Argentina/Jujuy'), 'confirmada', 36000, true, 0, 'sin_pago', null, null, null, null, null),
  ('20000000-0000-4000-8000-000000000020', 'd0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000031', ((((now() at time zone 'America/Argentina/Jujuy')::date + 1) + time '20:00') at time zone 'America/Argentina/Jujuy'), ((((now() at time zone 'America/Argentina/Jujuy')::date + 1) + time '21:00') at time zone 'America/Argentina/Jujuy'), 'confirmada', 0, true, 0, 'sin_pago', null, null, 'f0000000-0000-4000-8000-000000000010', null, null),
  ('20000000-0000-4000-8000-000000000021', 'd0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000031', ((((now() at time zone 'America/Argentina/Jujuy')::date + 1) + time '21:00') at time zone 'America/Argentina/Jujuy'), ((((now() at time zone 'America/Argentina/Jujuy')::date + 1) + time '22:00') at time zone 'America/Argentina/Jujuy'), 'confirmada', 0, true, 0, 'sin_pago', null, null, 'f0000000-0000-4000-8000-000000000011', null, null),
  ('20000000-0000-4000-8000-000000000022', 'd0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000031', ((((now() at time zone 'America/Argentina/Jujuy')::date + 1) + time '22:00') at time zone 'America/Argentina/Jujuy'), ((((now() at time zone 'America/Argentina/Jujuy')::date + 1) + time '23:00') at time zone 'America/Argentina/Jujuy'), 'confirmada', 0, true, 0, 'sin_pago', null, null, 'f0000000-0000-4000-8000-000000000012', null, null),
  ('20000000-0000-4000-8000-000000000023', 'd0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000031', ((((now() at time zone 'America/Argentina/Jujuy')::date + 8) + time '20:00') at time zone 'America/Argentina/Jujuy'), ((((now() at time zone 'America/Argentina/Jujuy')::date + 8) + time '21:00') at time zone 'America/Argentina/Jujuy'), 'confirmada', 0, true, 0, 'sin_pago', null, null, 'f0000000-0000-4000-8000-000000000013', null, null),
  ('20000000-0000-4000-8000-000000000024', 'd0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000031', ((((now() at time zone 'America/Argentina/Jujuy')::date + 8) + time '21:00') at time zone 'America/Argentina/Jujuy'), ((((now() at time zone 'America/Argentina/Jujuy')::date + 8) + time '22:00') at time zone 'America/Argentina/Jujuy'), 'confirmada', 0, true, 0, 'sin_pago', null, null, 'f0000000-0000-4000-8000-000000000014', null, null),
  ('20000000-0000-4000-8000-000000000025', 'd0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000031', ((((now() at time zone 'America/Argentina/Jujuy')::date + 8) + time '22:00') at time zone 'America/Argentina/Jujuy'), ((((now() at time zone 'America/Argentina/Jujuy')::date + 8) + time '23:00') at time zone 'America/Argentina/Jujuy'), 'confirmada', 0, true, 0, 'sin_pago', null, null, 'f0000000-0000-4000-8000-000000000015', null, null)
on conflict do nothing;

insert into player_requests (id, team_id, created_by, position, needed, starts_at, field_id, venue_text, zone, level, modality, notes, status) values
  ('10000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002', 'arquero', 1, ((((now() at time zone 'America/Argentina/Jujuy')::date + 2) + time '21:00') at time zone 'America/Argentina/Jujuy'), 'd0000000-0000-4000-8000-000000000004', null, 'La Loma', 'intermedio', 'f5', 'Nos falta un arquero para el amistoso contra Yungas. Se paga la cancha entre todos.', 'abierto'),
  ('10000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000017', 'delantero', 1, ((((now() at time zone 'America/Argentina/Jujuy')::date + 3) + time '20:00') at time zone 'America/Argentina/Jujuy'), 'd0000000-0000-4000-8000-000000000002', null, 'Barrio Ledesma', null, 'f5', 'Buscamos un 9 para completar. Categoría +30, buena onda.', 'abierto'),
  ('10000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000022', null, 2, ((((now() at time zone 'America/Argentina/Jujuy')::date + 5) + time '22:00') at time zone 'America/Argentina/Jujuy'), 'd0000000-0000-4000-8000-000000000005', null, 'La Loma', 'avanzado', 'f5', 'Faltan dos para el desafío con La Loma. Cualquier puesto.', 'abierto'),
  ('10000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000012', 'defensor', 1, ((((now() at time zone 'America/Argentina/Jujuy')::date + 4) + time '19:00') at time zone 'America/Argentina/Jujuy'), 'd0000000-0000-4000-8000-000000000006', null, 'Calilegua', 'principiante', 'f7', 'Picadito de fútbol 7 en Calilegua, nos falta un defensor.', 'abierto')
on conflict do nothing;

insert into player_request_applications (request_id, player_id, message, status) values
  ('10000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000021', 'Atajo todos los jueves, cuenten conmigo.', 'pendiente'),
  ('10000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000005', null, 'pendiente')
on conflict do nothing;

insert into team_search_posts (id, player_id, position, zone, level, modality, days, notes, status) values
  ('30000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000030', 'mediocampista', 'Barrio San Martín', 'principiante', 'f5', array[2,4]::smallint[], 'Me mudé hace poco, busco equipo para jugar los martes o jueves.', 'abierto'),
  ('30000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000020', 'mediocampista', 'Barrio Jardín', 'principiante', 'f7', array[6]::smallint[], 'Busco equipo +40 para los sábados.', 'abierto')
on conflict do nothing;

insert into match_applications (match_id, team_id, created_by, message, status, created_at) values
  ('f0000000-0000-4000-8000-000000000104', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002', '¡Vamos! Nosotros llevamos pelota y pecheras.', 'pendiente', ((((now() at time zone 'America/Argentina/Jujuy')::date + -1) + time '18:30') at time zone 'America/Argentina/Jujuy')),
  ('f0000000-0000-4000-8000-000000000104', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000017', 'Somos +30, si les sirve nos sumamos.', 'pendiente', ((((now() at time zone 'America/Argentina/Jujuy')::date + -1) + time '21:10') at time zone 'America/Argentina/Jujuy')),
  ('f0000000-0000-4000-8000-000000000106', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', null, 'pendiente', ((((now() at time zone 'America/Argentina/Jujuy')::date + 0) + time '09:15') at time zone 'America/Argentina/Jujuy'))
on conflict do nothing;

commit;
