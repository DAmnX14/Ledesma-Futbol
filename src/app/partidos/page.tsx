import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { MatchCard } from "@/components/cards";
import { ButtonLink, EmptyState, PageHeader, Skeleton } from "@/components/ui";
import { currentUser, list } from "@/lib/db";
import { matchViews, rivalPosts, teamsOfPlayer } from "@/lib/queries";

export const metadata: Metadata = { title: "Partidos" };

const TABS = [
  { id: "proximos", label: "Próximos" },
  { id: "rival", label: "Busco rival" },
  { id: "desafios", label: "Desafíos" },
  { id: "resultados", label: "Resultados" },
];

export default function Page({ searchParams }: PageProps<"/partidos">) {
  return (
    <>
      <PageHeader title="Partidos" subtitle="Tu agenda, rivales, desafíos y resultados." action={<ButtonLink href="/partidos/nuevo" small className="whitespace-nowrap">+ Amistoso</ButtonLink>} />
      <Suspense fallback={<Skeleton rows={5} />}><Content searchParams={searchParams} /></Suspense>
    </>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/partidos">["searchParams"] }) {
  const sp = await searchParams;
  const tab = TABS.some((t) => t.id === sp.tab) ? (sp.tab as string) : "proximos";
  const me = await currentUser();
  const mine = sp.mios === "1" && me;
  const myTeams = me ? (await teamsOfPlayer(me.id)).map((m) => m.team_id) : [];
  const now = new Date().toISOString();
  let rows = await list("matches");
  if (mine) rows = rows.filter((m) => myTeams.includes(m.home_team_id) || (m.away_team_id && myTeams.includes(m.away_team_id)));
  if (tab === "proximos") rows = rows.filter((m) => m.status === "confirmado" && m.starts_at >= now).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  if (tab === "desafios") rows = rows.filter((m) => m.status === "propuesto" && m.starts_at >= now).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  if (tab === "resultados") rows = rows.filter((m) => m.status === "jugado").sort((a, b) => b.starts_at.localeCompare(a.starts_at));
  if (tab === "rival") rows = [];
  const views = await matchViews(rows.slice(0, 60));
  const rivals = tab === "rival" ? (await rivalPosts()).filter(({ v }) => !mine || myTeams.includes(v.match.home_team_id)) : [];
  const q = (t: string, m: boolean) => `/partidos?tab=${t}${m ? "&mios=1" : ""}`;

  return (
    <div className="mx-auto max-w-5xl px-4 py-5">
      <nav aria-label="Secciones" className="mb-3 grid grid-cols-4 gap-1 rounded-xl bg-negro p-1">
        {TABS.map((t) => (
          <Link key={t.id} href={q(t.id, Boolean(mine))} aria-current={tab === t.id ? "page" : undefined}
            className={`titulo flex min-h-11 items-center justify-center rounded-lg px-1 text-center text-sm leading-tight sm:text-base ${tab === t.id ? "bg-dorado text-negro" : "text-dorado-claro"}`}>{t.label}</Link>
        ))}
      </nav>
      {me && (
        <div className="mb-4 flex gap-2 text-sm">
          <Link href={q(tab, false)} className={`rounded-full border px-4 py-2 font-semibold ${!mine ? "border-negro bg-negro text-dorado" : "border-negro/30"}`}>Todos</Link>
          <Link href={q(tab, true)} className={`rounded-full border px-4 py-2 font-semibold ${mine ? "border-negro bg-negro text-dorado" : "border-negro/30"}`}>Mis equipos</Link>
        </div>
      )}
      {tab === "rival" ? (
        <>
          <div className="mb-4 rounded-xl bg-negro p-4 text-blanco">
            <p className="titulo text-xl text-dorado">¿No tienen con quién jugar?</p>
            <p className="mt-1 text-sm text-dorado-claro">Publicá día y hora. Los equipos se postulan y vos elegís el rival.</p>
            <ButtonLink href="/partidos/nuevo?tipo=rival" full className="mt-3">+ Publicar &quot;Busco rival&quot;</ButtonLink>
          </div>
          {rivals.length ? <div className="grid gap-3 md:grid-cols-2">{rivals.map(({ v, applications }) => <MatchCard key={v.match.id} v={v} applications={applications} />)}</div>
            : <EmptyState title="Nadie busca rival ahora">Sé el primero en publicar.</EmptyState>}
        </>
      ) : views.length ? <div className="grid gap-3 md:grid-cols-2">{views.map((v) => <MatchCard key={v.match.id} v={v} />)}</div>
        : <EmptyState title={tab === "desafios" ? "No hay desafíos pendientes" : tab === "resultados" ? "Todavía no hay resultados" : "No hay partidos agendados"}
          action={<ButtonLink href="/partidos/nuevo">Desafiar a un equipo</ButtonLink>} />}
    </div>
  );
}
