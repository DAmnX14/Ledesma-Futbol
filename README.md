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
2. En el SQL Editor corré, en orden, `supabase/migrations/20261218000001_schema.sql`, `supabase/migrations/20261218000002_security.sql` y (opcional) `supabase/seed.sql`. Con la CLI: `supabase db reset` hace todo.
3. Copiá `.env.example` a `.env.local` y completá la URL y la anon key.
4. Para entrar con Google: Authentication → Providers → Google, y agregá `https://TU-DOMINIO/auth/callback` en las Redirect URLs.

Cuentas del seed: `jugador1@ledesmafutbol.test` … `jugador30@…`, `dueno1@…` … `dueno3@…`, `admin@ledesmafutbol.test`. Contraseña: `ledesma2027`.

Si cambiás `src/lib/seed/data.ts`, regenerá el SQL con `npm run seed:sql`.

## Mercado Pago (seña)

Queda preparado: con `MP_ACCESS_TOKEN` y `SUPABASE_SERVICE_ROLE_KEY` configurados, al reservar en un complejo con seña se crea una preferencia de pago y el webhook `/api/mercadopago/webhook` actualiza la reserva. Sin esas variables, las reservas se confirman sin pago online.
