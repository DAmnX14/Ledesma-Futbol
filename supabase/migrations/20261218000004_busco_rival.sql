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
