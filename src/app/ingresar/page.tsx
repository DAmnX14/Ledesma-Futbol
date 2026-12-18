import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { demoLogin, loginWithGoogle } from "@/app/actions/auth";
import { Avatar, Badge, Button, Card, Divider, Notice, PageHeader, Skeleton } from "@/components/ui";
import { isDemo, list } from "@/lib/db";
import { POSITIONS } from "@/lib/labels";
import { LoginForm } from "./forms";

export const metadata: Metadata = { title: "Ingresar" };

export default function Page({ searchParams }: PageProps<"/ingresar">) {
  return (
    <>
      <PageHeader title="Ingresar" subtitle="Entrá para armar equipos, reservar y jugar." />
      <Suspense fallback={<Skeleton />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/ingresar">["searchParams"] }) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : "/";
  const error = typeof sp.error === "string" ? sp.error : null;
  return (
    <div className="mx-auto max-w-md space-y-5 px-4 py-6">
      {error && <Notice tone="error">{error === "demo" ? "El ingreso con Google necesita Supabase configurado." : "No pudimos completar el ingreso. Probá de nuevo."}</Notice>}
      {isDemo ? <DemoUsers next={next} /> : (
        <>
          <form action={loginWithGoogle}>
            <input type="hidden" name="next" value={next} />
            <Button kind="outline-dark" full>
              <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3A12 12 0 1 1 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7A20 20 0 1 0 44 24c0-1.2-.1-2.3-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8A12 12 0 0 1 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7A20 20 0 0 0 6.3 14.7z"/><path fill="#4CAF50" d="M24 44a20 20 0 0 0 13.4-5.2l-6.2-5.2A12 12 0 0 1 12.7 28l-6.5 5A20 20 0 0 0 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3a12 12 0 0 1-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.2-.1-2.3-.4-3.5z"/></svg>
              Continuar con Google
            </Button>
          </form>
          <Divider />
          <LoginForm next={next} />
        </>
      )}
      <p className="text-center text-sm">¿No tenés cuenta? <Link href="/registro" className="font-semibold text-negro underline decoration-dorado decoration-2 underline-offset-4">Registrate</Link></p>
    </div>
  );
}

async function DemoUsers({ next }: { next: string }) {
  const [profiles, complexes] = await Promise.all([list("profiles"), list("complexes")]);
  const owners = new Set(complexes.map((c) => c.owner_id));
  const featured = [profiles[1], profiles[6], profiles[20], ...profiles.filter((p) => owners.has(p.id)), ...profiles.filter((p) => p.is_admin)];
  return (
    <Card>
      <Badge tone="gold">Modo demo</Badge>
      <p className="mt-2 text-sm">Supabase todavía no está configurado, así que la app usa los datos de ejemplo. Entrá como cualquiera de estos usuarios para probarla:</p>
      <ul className="mt-3 space-y-2">
        {featured.map((p) => (
          <li key={p.id}>
            <form action={demoLogin}>
              <input type="hidden" name="user" value={p.id} />
              <input type="hidden" name="next" value={next} />
              <button className="flex min-h-14 w-full items-center gap-3 rounded-lg border border-negro/15 bg-blanco px-3 text-left hover:border-dorado">
                <Avatar name={p.full_name} size={36} />
                <span className="flex-1">
                  <span className="block font-semibold">{p.full_name}</span>
                  <span className="block text-xs text-negro/60">
                    {p.is_admin ? "Administrador" : owners.has(p.id) ? "Dueño de complejo" : `Capitán · ${p.position ? POSITIONS[p.position] : "Jugador"}`}
                    {p.id === profiles[20].id && " (sin capitanía)"}
                  </span>
                </span>
              </button>
            </form>
          </li>
        ))}
      </ul>
    </Card>
  );
}
