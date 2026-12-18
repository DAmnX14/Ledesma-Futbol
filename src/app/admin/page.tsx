import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { moderateDelete, toggleAdmin, toggleFeatured } from "@/app/actions/admin";
import { Badge, Button, PageHeader, Section, SectionTitle, Skeleton, Stat } from "@/components/ui";
import { list } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatWhen } from "@/lib/time";

export const metadata: Metadata = { title: "Administración" };

export default function Page() {
  return (
    <>
      <PageHeader title="Administración" subtitle="Moderación de usuarios, equipos, canchas y avisos." />
      <Suspense fallback={<Skeleton rows={6} />}><Content /></Suspense>
    </>
  );
}

function Del({ id, kind, label = "Borrar" }: { id: string; kind: string; label?: string }) {
  return <form action={moderateDelete}><input type="hidden" name="id" value={id} /><input type="hidden" name="kind" value={kind} /><Button kind="danger" small>{label}</Button></form>;
}

async function Content() {
  const user = await requireUser("/admin");
  if (!user.is_admin) notFound();
  const [profiles, teams, complexes, tournaments, requests, posts, bookings] = await Promise.all([
    list("profiles"), list("teams"), list("complexes"), list("tournaments"), list("player_requests"), list("team_search_posts"), list("bookings"),
  ]);
  const row = "flex flex-wrap items-center gap-2 rounded-lg bg-blanco/70 p-2 text-sm";
  return (
    <>
      <Section dark className="py-6">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat dark label="Usuarios" value={profiles.length} /><Stat dark label="Equipos" value={teams.length} />
          <Stat dark label="Complejos" value={complexes.length} /><Stat dark label="Reservas" value={bookings.length} />
        </div>
      </Section>
      <Section>
        <div className="grid gap-8 md:grid-cols-2">
          <div>
            <SectionTitle>Complejos</SectionTitle>
            <ul className="space-y-1.5">{complexes.map((c) => (
              <li key={c.id} className={row}><Link href={`/canchas/${c.slug}`} className="flex-1 font-semibold">{c.name}</Link>
                <form action={toggleFeatured}><input type="hidden" name="id" value={c.id} /><Button kind={c.is_featured ? "primary" : "outline-dark"} small>{c.is_featured ? "★ Destacado" : "Destacar"}</Button></form></li>
            ))}</ul>
          </div>
          <div>
            <SectionTitle>Avisos &quot;Me falta uno&quot;</SectionTitle>
            <ul className="space-y-1.5">{requests.map((r) => (
              <li key={r.id} className={row}><Link href={`/buscar/avisos/${r.id}`} className="flex-1">{teams.find((t) => t.id === r.team_id)?.name} · {formatWhen(r.starts_at)}</Link><Badge>{r.status}</Badge><Del id={r.id} kind="aviso" /></li>
            ))}
            {posts.map((p) => (
              <li key={p.id} className={row}><span className="flex-1">Busco equipo · {profiles.find((x) => x.id === p.player_id)?.full_name}</span><Del id={p.id} kind="busqueda" /></li>
            ))}</ul>
          </div>
          <div>
            <SectionTitle>Equipos</SectionTitle>
            <ul className="space-y-1.5">{teams.map((t) => <li key={t.id} className={row}><Link href={`/equipos/${t.slug}`} className="flex-1 font-semibold">{t.name}</Link><Del id={t.id} kind="equipo" /></li>)}</ul>
          </div>
          <div>
            <SectionTitle>Torneos</SectionTitle>
            <ul className="space-y-1.5">{tournaments.map((t) => <li key={t.id} className={row}><Link href={`/torneos/${t.slug}`} className="flex-1 font-semibold">{t.name}</Link><Del id={t.id} kind="torneo" /></li>)}</ul>
          </div>
          <div className="md:col-span-2">
            <SectionTitle>Usuarios</SectionTitle>
            <ul className="grid gap-1.5 sm:grid-cols-2">{profiles.map((p) => (
              <li key={p.id} className={row}><Link href={`/jugadores/${p.id}`} className="flex-1">{p.full_name}</Link>
                {p.id !== user.id && <form action={toggleAdmin}><input type="hidden" name="id" value={p.id} /><Button kind={p.is_admin ? "primary" : "outline-dark"} small>{p.is_admin ? "Admin" : "Hacer admin"}</Button></form>}</li>
            ))}</ul>
          </div>
        </div>
      </Section>
    </>
  );
}
