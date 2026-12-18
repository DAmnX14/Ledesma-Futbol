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
