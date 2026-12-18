import type { Metadata } from "next";
import { Suspense } from "react";
import { TournamentCard } from "@/components/cards";
import { ButtonLink, EmptyState, PageHeader, Section, SectionTitle, Skeleton } from "@/components/ui";
import { currentUser, list } from "@/lib/db";
import { tournamentCards } from "@/lib/queries";

export const metadata: Metadata = { title: "Torneos" };

export default function Page() {
  return (
    <>
      <PageHeader title="Torneos" subtitle="Inscribí a tu equipo y seguí las tablas." action={<Suspense><CreateButton /></Suspense>} />
      <Suspense fallback={<Skeleton rows={4} />}><Content /></Suspense>
    </>
  );
}

async function CreateButton() {
  const me = await currentUser();
  if (!me) return null;
  const owns = (await list("complexes", { owner_id: me.id })).length > 0;
  return me.is_admin || owns ? <ButtonLink href="/torneos/nuevo" small>+ Crear</ButtonLink> : null;
}

async function Content() {
  const cards = await tournamentCards();
  const groups = [
    { title: "Inscripción abierta", items: cards.filter((c) => c.tournament.status === "inscripcion"), dark: true },
    { title: "En curso", items: cards.filter((c) => c.tournament.status === "en_curso"), dark: false },
    { title: "Finalizados", items: cards.filter((c) => c.tournament.status === "finalizado"), dark: true },
  ].filter((g) => g.items.length);
  if (!groups.length) return <Section><EmptyState title="Todavía no hay torneos" /></Section>;
  return groups.map((g) => (
    <Section key={g.title} dark={g.dark}>
      <SectionTitle dark={g.dark} laurels>{g.title}</SectionTitle>
      <div className="grid gap-4 md:grid-cols-2">{g.items.map((c) => <TournamentCard key={c.tournament.id} {...c} />)}</div>
    </Section>
  ));
}
