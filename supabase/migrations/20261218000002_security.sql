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
