# Ledesma Fútbol · Arquitectura

## 1. Base de datos (Supabase / PostgreSQL)

Migraciones en `supabase/migrations/`:

| Archivo | Contenido |
|---|---|
| `…001_schema.sql` | Tipos, tablas, restricciones, vistas de estadísticas y triggers de alta |
| `…002_security.sql` | Seguridad a nivel de fila (RLS), notificaciones automáticas, Storage y funciones RPC |
| `…003_reminders_admin.sql` | Recordatorios 24 h y 2 h antes de cada partido (`send_match_reminders`, programable con pg_cron) y políticas de moderación del administrador |
| `seed.sql` | Datos de ejemplo, generado con `npm run seed:sql` a partir de `src/lib/seed/data.ts` |

### Diagrama de relaciones

```mermaid
erDiagram
  auth_users ||--|| profiles : "1 a 1"
  profiles ||--o{ teams : "capitán"
  teams ||--o{ team_members : plantel
  profiles ||--o{ team_members : "juega en"
  profiles ||--o{ complexes : "dueño"
  complexes ||--o{ fields : canchas
  fields ||--o{ field_blocks : "turnos bloqueados"
  fields ||--o{ bookings : reservas
  profiles ||--o{ bookings : "reserva"
  matches |o--o{ bookings : "vinculada a"
  teams ||--o{ matches : "local / visitante"
  fields |o--o{ matches : "se juega en"
  tournaments |o--o{ matches : fixture
  matches ||--o{ match_messages : "chat del desafío"
  matches ||--o{ match_applications : "busco rival"
  teams ||--o{ match_applications : "se postula"
  matches ||--o{ match_players : formación
  matches ||--o{ match_goals : goles
  matches ||--o{ match_cards : tarjetas
  matches ||--o{ fair_play_ratings : "fair play"
  profiles ||--o{ tournaments : organiza
  complexes |o--o{ tournaments : sede
  tournaments ||--o{ tournament_teams : inscriptos
  teams ||--o{ tournament_teams : "se inscribe"
  tournaments ||--o{ sanctions : sanciones
  teams ||--o{ player_requests : "Me falta uno"
  player_requests ||--o{ player_request_applications : postulaciones
  profiles ||--o{ player_request_applications : "se postula"
  profiles ||--o{ team_search_posts : "Busco equipo"
  profiles ||--o{ notifications : recibe
```

### Tablas

| Tabla | Para qué | Campos clave |
|---|---|---|
| `profiles` | Ficha del jugador (1:1 con `auth.users`) | nombre, apodo, nacimiento, posición, pie, nivel, zona, foto, WhatsApp + permiso para mostrarlo, disponible, días y horarios (`availability` jsonb), `is_admin` |
| `teams` | Equipos | nombre, slug, escudo, colores, barrio, categoría (libre/+30/+40/femenino/mixto), modalidad (F5/7/8/11), capitán, código de invitación (privado) |
| `team_members` | Plantel | rol (capitán/delegado/jugador), estado (activo/invitado/solicitado), número de camiseta |
| `complexes` | Complejos de canchas | dueño, dirección, lat/lng, **WhatsApp obligatorio**, fotos, servicios, horario de apertura y cierre, seña |
| `fields` | Canchas de cada complejo | tipo, superficie, techada, precio por hora, precio nocturno (desde `night_from`) y de fin de semana |
| `field_blocks` | Turnos bloqueados por el dueño | cancha, desde, hasta, motivo |
| `bookings` | Reservas | cancha, usuario, desde/hasta, estado (pendiente/confirmada/rechazada/cancelada), pagada, seña y campos de Mercado Pago, partido vinculado |
| `matches` | Amistosos y partidos de torneo | local, visitante (vacío = "Busco rival"), fecha, cancha o lugar libre, detalle del aviso, estado, resultado, torneo, fecha y grupo |
| `match_applications` | Equipos que se postulan a un "Busco rival" | equipo, capitán que postuló, mensaje, estado (pendiente/aceptada/rechazada) |
| `match_messages` | Chat para acordar un desafío | autor, mensaje, contrapropuesta de horario |
| `match_players`, `match_goals`, `match_cards` | Formación, goles (con asistencia), tarjetas | |
| `fair_play_ratings` | Valoración del rival (1 a 5) | |
| `tournaments` | Torneos | organizador, sede, modalidad, categoría, formato (liga/eliminación/grupos+playoffs), cupo, costo, fechas, reglamento, puntos |
| `tournament_teams` | Inscripciones | estado, grupo, pagó |
| `sanctions` | Suspensiones | jugador, fechas de suspensión |
| `player_requests` | Avisos "Me falta uno" | equipo, posición, cuántos, cuándo, cancha, zona, nivel |
| `player_request_applications` | Postulaciones a un aviso | estado (pendiente/aceptada/rechazada) |
| `team_search_posts` | "Busco equipo" (el jugador busca) | posición, zona, nivel, días |
| `notifications` | Notificaciones dentro de la app | tipo, título, link, leída |

**Otras:** `match_reminders` (evita mandar dos veces el mismo recordatorio).

**Vistas:** `public_profiles` (perfil sin WhatsApp salvo permiso), `field_occupancy` (grilla pública: qué está ocupado, sin decir quién reservó), `player_stats`, `tournament_standings`, `tournament_scorers`.

### Reglas importantes en la base

- **Nunca dos reservas en la misma cancha y horario:** restricción de exclusión `bookings_no_overlap` sobre `tstzrange(starts_at, ends_at)` para reservas pendientes o confirmadas. Un trigger impide además reservar sobre un turno bloqueado.
- **Cada uno edita solo lo suyo (RLS):** perfil propio; equipos solo capitán o delegados; complejos, canchas, bloqueos y gestión de reservas solo el dueño; el usuario solo ve y cancela sus reservas; torneos solo admins o dueños de complejos; resultados solo capitanes de los equipos del partido u organizador del torneo.
- **Privacidad:** el WhatsApp del jugador solo se ve si dio permiso; el código de invitación del equipo solo lo ven capitán y delegados (RPC `team_invite_code`), y quien lo tiene se suma con `join_team_by_code`.
- **Busco rival:** un equipo publica un amistoso sin rival; otros capitanes postulan a su equipo (`match_applications`). Solo el que publicó elige, con la función `choose_rival`, que en una sola operación confirma el partido, acepta al elegido y descarta al resto. Nadie puede "tomar" el partido por su cuenta ni postularse a uno propio, confirmado o vencido.
- **Nadie se hace admin solo:** un trigger ignora cambios de `is_admin` hechos por quien no es admin.
- **Notificaciones automáticas** (triggers): invitaciones y pedidos para unirse, desafíos recibidos/aceptados/rechazados, equipos postulados a un "Busco rival" y rival elegido/descartado, postulaciones a "Me falta uno", reservas nuevas y confirmadas/rechazadas. Llegan en tiempo real (Supabase Realtime).

## 2. Mapa de páginas

Menú inferior en el celular: **Inicio · Partidos · Torneos · Canchas · Perfil**.

```
/                         Inicio: logo, buscador, próximos partidos, torneos, "Me falta uno", canchas destacadas
/buscador?q=              Búsqueda general (equipos, jugadores, canchas, torneos)
/ingresar  /registro      Email + contraseña o Google (modo demo: elegir usuario de prueba)
/auth/callback            Vuelta de Google y de la confirmación de email
/notificaciones           Notificaciones (en tiempo real)

/perfil                   Mi ficha, disponibilidad, invitaciones, mis equipos, editar
/perfil/reservas          Mis reservas (cancelar)
/jugadores                Buscar jugadores disponibles (posición, zona, nivel, día)
/jugadores/[id]           Perfil público con estadísticas, WhatsApp (si lo permite) e "Invitar a mi equipo"

/equipos                  Lista de equipos
/equipos/nuevo            Crear equipo
/equipos/[slug]           Perfil público: plantel, historial, goleadores; capitán: solicitudes, invitar, editar
/unirse/[codigo]          Enlace de invitación

/canchas                  Complejos con mapa y filtros
/canchas/[slug]           Complejo: WhatsApp, grilla de turnos por día, reservar, precios, mapa
/panel                    Dueño: pendientes, turnos de hoy, mis complejos (o registrar uno)
/panel/complejos/[id]     Grilla del día, reserva manual, bloquear turnos, canchas y precios, datos
/panel/reservas           Todas las reservas e historial

/partidos                 Agenda: próximos, busco rival, desafíos, resultados (filtro "mis partidos")
/partidos/nuevo           Publicar "Busco rival" (abierto) o desafiar directo a un equipo
/partidos/[id]            Detalle: postularse / elegir rival, aceptar/rechazar/contraproponer, chat, resultado, fair play, Google Calendar
/buscar                   "Me falta uno" y "Busco equipo" con filtros
/buscar/nuevo             Publicar aviso
/buscar/avisos/[id]       Aviso: postularse; capitán acepta o rechaza

/torneos                  Torneos abiertos, en curso y finalizados
/torneos/nuevo            Crear torneo (admin o dueño de complejo)
/torneos/[slug]           Página pública: tabla, fixture, goleadores, valla menos vencida, tarjetas, reglamento, inscripción
/admin                    Moderación (administradores)
```

## 3. Estructura del código

```
src/
  app/                 Páginas (App Router) y acciones de servidor (app/actions)
  components/          UI con la identidad del escudo (ui.tsx, cards.tsx, slot-grid.tsx, map.tsx…)
  lib/
    db.ts              Acceso a datos: Supabase con RLS, o datos de ejemplo en memoria (modo demo)
    queries.ts         Consultas de dominio (grilla de turnos, tabla de posiciones, fichas…)
    seed/data.ts       Datos de ejemplo (fuente única del modo demo y de seed.sql)
    mercadopago.ts     Seña con Mercado Pago (se activa con MP_ACCESS_TOKEN)
    time.ts            Fechas en hora de Jujuy (UTC-3)
  proxy.ts             Refresca la sesión de Supabase
supabase/              Migraciones y seed
```
