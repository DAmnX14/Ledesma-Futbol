# Ledesma Fútbol

Plataforma para organizar el fútbol amateur de Ledesma (Jujuy): equipos, jugadores, "Me falta uno", amistosos, torneos y reservas de canchas. Pensada primero para el celular.

**Stack:** Next.js 16 (App Router) + Tailwind CSS 4 · Supabase (Auth, PostgreSQL con RLS, Storage, Realtime) · Leaflet + OpenStreetMap.

La estructura de la base de datos y el mapa de páginas están en [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md).

## Probarla ya (modo demo)

Sin configurar nada, la app arranca con los datos de ejemplo en memoria y deja entrar como cualquier usuario de prueba:

```bash
npm install
```

```bash
npm run dev
```

Abrí http://localhost:3000 → **Ingresar** → elegí un usuario (capitán, jugador, dueño de complejo o admin). Los cambios del modo demo viven en memoria y se pierden al reiniciar.

## Conectar Supabase

1. Creá un proyecto en Supabase.
2. En el SQL Editor pegá entero `supabase/instalar-todo.sql` y tocá **Run** (crea tablas, seguridad, recordatorios y datos de ejemplo). Si no querés datos de ejemplo, corré solo los tres archivos de `supabase/migrations/` en orden. Con la CLI: `supabase db reset`.
3. Copiá `.env.example` a `.env.local` y completá la URL y la anon key.
4. Para entrar con Google: Authentication → Providers → Google, y agregá `https://TU-DOMINIO/auth/callback` en las Redirect URLs.

Cuentas del seed: `jugador1@ledesmafutbol.test` … `jugador30@…`, `dueno1@…` … `dueno3@…`, `admin@ledesmafutbol.test`. Contraseña: `ledesma2027`.

Si cambiás `src/lib/seed/data.ts`, regenerá el SQL con `npm run seed:sql`.

## Recordatorios de partidos

La migración `…003` crea `send_match_reminders()`, que avisa a todos los jugadores de los dos equipos 24 h y 2 h antes de cada partido confirmado (notificación en la app, sin duplicados). Para que corra sola, activá la extensión **pg_cron** en Supabase y ejecutá:

```sql
select cron.schedule('recordatorios-partidos', '*/15 * * * *', $$ select send_match_reminders() $$);
```

Para mandarlos también por email, falta una Edge Function que lea las notificaciones de tipo `recordatorio` y las envíe con un proveedor de email (Resend, SendGrid, etc.). Cada partido confirmado ofrece además "Google Calendar" y un archivo `.ics` que ya trae alarmas 24 h y 2 h antes.

## Mercado Pago (seña)

Queda preparado: con `MP_ACCESS_TOKEN` y `SUPABASE_SERVICE_ROLE_KEY` configurados, al reservar en un complejo con seña se crea una preferencia de pago y el webhook `/api/mercadopago/webhook` actualiza la reserva. Sin esas variables, las reservas se confirman sin pago online.
