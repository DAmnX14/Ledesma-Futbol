import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Badge, ButtonLink, Notice, PageHeader, Skeleton, TeamCrest } from "@/components/ui";
import { list } from "@/lib/db";
import { CATEGORIES, MODALITIES } from "@/lib/labels";
import { teamRecord } from "@/lib/queries";

export const metadata: Metadata = { title: "Equipos" };

export default function Page({ searchParams }: PageProps<"/equipos">) {
  return (
    <>
      <PageHeader title="Equipos" subtitle="Los equipos del fútbol amateur de Ledesma." action={<ButtonLink href="/equipos/nuevo" small>+ Crear</ButtonLink>} />
      <Suspense fallback={<Skeleton rows={6} />}><Content searchParams={searchParams} /></Suspense>
    </>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/equipos">["searchParams"] }) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.toLowerCase() : "";
  const [teams, members, matches] = await Promise.all([list("teams"), list("team_members", { status: "activo" }), list("matches", { status: "jugado" })]);
  const shown = teams.filter((t) => !q || t.name.toLowerCase().includes(q) || (t.neighborhood ?? "").toLowerCase().includes(q))
    .sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      {sp.error === "codigo" && <div className="mb-4"><Notice tone="error">El enlace de invitación no es válido.</Notice></div>}
      <form className="mb-5 flex gap-2" role="search">
        <input name="q" defaultValue={q} placeholder="Buscar por nombre o barrio" aria-label="Buscar equipos" className="min-h-12 flex-1 rounded-lg border border-negro/25 bg-blanco px-3" />
        <button className="min-h-12 rounded-lg bg-negro px-4 font-semibold text-dorado">Buscar</button>
      </form>
      <ul className="grid gap-3 sm:grid-cols-2">
        {shown.map((t) => {
          const r = teamRecord(t.id, matches);
          return (
            <li key={t.id}>
              <Link href={`/equipos/${t.slug}`} className="escudo-borde flex items-center gap-3 rounded-xl bg-negro p-3 text-blanco hover:bg-negro-2">
                <TeamCrest team={t} size={52} />
                <div className="min-w-0 flex-1">
                  <p className="titulo truncate text-xl">{t.name}</p>
                  <p className="text-xs text-dorado-claro">{t.neighborhood} · {members.filter((m) => m.team_id === t.id).length} jugadores</p>
                  <div className="mt-1 flex gap-1"><Badge tone="light">{MODALITIES[t.modality]}</Badge><Badge tone="light">{CATEGORIES[t.category]}</Badge></div>
                </div>
                <div className="text-right text-xs text-dorado-claro">
                  <span className="titulo block text-lg text-dorado">{r.won}-{r.drawn}-{r.lost}</span>G-E-P
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
