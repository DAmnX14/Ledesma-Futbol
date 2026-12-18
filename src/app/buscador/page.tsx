import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Avatar, EmptyState, PageHeader, Section, SectionTitle, Skeleton, TeamCrest } from "@/components/ui";
import { IconField, IconTrophy } from "@/components/icons";
import { list } from "@/lib/db";
import { POSITIONS } from "@/lib/labels";

export const metadata: Metadata = { title: "Buscar" };

export default function Page({ searchParams }: PageProps<"/buscador">) {
  return (
    <>
      <PageHeader title="Buscar" />
      <Suspense fallback={<Skeleton rows={4} />}><Content searchParams={searchParams} /></Suspense>
    </>
  );
}

const norm = (s: string | null | undefined) => (s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

async function Content({ searchParams }: { searchParams: PageProps<"/buscador">["searchParams"] }) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const n = norm(q);
  const [teams, profiles, complexes, tournaments] = n ? await Promise.all([list("teams"), list("profiles"), list("complexes"), list("tournaments")]) : [[], [], [], []];
  const t = teams.filter((x) => norm(x.name).includes(n) || norm(x.neighborhood).includes(n)).slice(0, 8);
  const p = profiles.filter((x) => x.position && (norm(x.full_name).includes(n) || norm(x.nickname).includes(n))).slice(0, 8);
  const c = complexes.filter((x) => norm(x.name).includes(n) || norm(x.address).includes(n) || norm(x.neighborhood).includes(n)).slice(0, 8);
  const to = tournaments.filter((x) => norm(x.name).includes(n)).slice(0, 8);
  const row = "escudo-borde-claro flex min-h-14 items-center gap-3 rounded-xl bg-blanco/70 px-3 py-2 hover:bg-blanco";

  return (
    <Section>
      <form role="search" className="mb-6 flex gap-2">
        <input name="q" defaultValue={q} autoFocus placeholder="Equipos, jugadores, canchas, torneos…" aria-label="Buscar" className="min-h-12 flex-1 rounded-lg border border-negro/25 bg-blanco px-3" />
        <button className="min-h-12 rounded-lg bg-negro px-4 font-semibold text-dorado">Buscar</button>
      </form>
      {!q ? <EmptyState title="¿Qué estás buscando?" /> : !(t.length + p.length + c.length + to.length) ? <EmptyState title={`No encontramos nada con “${q}”`} /> : (
        <div className="grid gap-8 md:grid-cols-2">
          {t.length > 0 && <div><SectionTitle>Equipos</SectionTitle><ul className="space-y-2">{t.map((x) => <li key={x.id}><Link href={`/equipos/${x.slug}`} className={row}><TeamCrest team={x} size={36} /><span className="font-semibold">{x.name}</span><span className="text-sm text-negro/60">{x.neighborhood}</span></Link></li>)}</ul></div>}
          {p.length > 0 && <div><SectionTitle>Jugadores</SectionTitle><ul className="space-y-2">{p.map((x) => <li key={x.id}><Link href={`/jugadores/${x.id}`} className={row}><Avatar name={x.full_name} src={x.avatar_url} size={36} /><span className="font-semibold">{x.nickname ?? x.full_name}</span><span className="text-sm text-negro/60">{x.position && POSITIONS[x.position]}</span></Link></li>)}</ul></div>}
          {c.length > 0 && <div><SectionTitle>Canchas</SectionTitle><ul className="space-y-2">{c.map((x) => <li key={x.id}><Link href={`/canchas/${x.slug}`} className={row}><IconField className="text-dorado" /><span className="font-semibold">{x.name}</span><span className="text-sm text-negro/60">{x.neighborhood}</span></Link></li>)}</ul></div>}
          {to.length > 0 && <div><SectionTitle>Torneos</SectionTitle><ul className="space-y-2">{to.map((x) => <li key={x.id}><Link href={`/torneos/${x.slug}`} className={row}><IconTrophy className="text-dorado" /><span className="font-semibold">{x.name}</span></Link></li>)}</ul></div>}
        </div>
      )}
    </Section>
  );
}
