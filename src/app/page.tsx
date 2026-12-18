import { Suspense } from "react";
import { BigLogo, ComplexCard, MatchCard, RequestCard, TournamentCard } from "@/components/cards";
import { IconSearch } from "@/components/icons";
import { ButtonLink, Divider, EmptyState, Section, SectionTitle, Skeleton, Stars } from "@/components/ui";
import { complexCards, openRequests, rivalPosts, tournamentCards, upcomingMatches } from "@/lib/queries";

export default function Home() {
  return (
    <>
      <section className="relative overflow-hidden bg-negro px-4 pb-10 pt-8 text-center text-blanco">
        <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "radial-gradient(circle at 50% 35%, #D4A63A 0, transparent 60%)" }} />
        <div className="relative mx-auto max-w-xl">
          <BigLogo />
          <h1 className="titulo mt-4 text-3xl sm:text-4xl">El fútbol amateur de Ledesma</h1>
          <p className="mt-2 text-dorado-claro">Armá tu equipo, conseguí rival, reservá cancha y jugá torneos. Todo desde el celu.</p>
          <form action="/buscador" role="search" className="mt-6 flex gap-2">
            <label htmlFor="q" className="sr-only">Buscar</label>
            <input id="q" name="q" placeholder="Buscar equipos, jugadores, canchas…" className="min-h-12 flex-1 rounded-lg border border-dorado bg-negro-2 px-4 text-blanco placeholder:text-dorado-claro/60 focus:outline-2 focus:outline-dorado" />
            <button className="flex min-h-12 w-12 items-center justify-center rounded-lg bg-dorado text-negro" aria-label="Buscar"><IconSearch /></button>
          </form>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <ButtonLink href="/buscar">Me falta uno</ButtonLink>
            <ButtonLink href="/partidos?tab=rival">Busco rival</ButtonLink>
            <ButtonLink href="/canchas" kind="secondary" className="col-span-2">Reservar cancha</ButtonLink>
          </div>
        </div>
      </section>

      <Section aria-labelledby="proximos">
        <SectionTitle id="proximos" action={<ButtonLink href="/partidos" kind="outline-dark" small>Ver todos</ButtonLink>}>Próximos partidos</SectionTitle>
        <Suspense fallback={<Skeleton />}><Upcoming /></Suspense>
      </Section>

      <Section aria-labelledby="busco-rival">
        <SectionTitle id="busco-rival" action={<ButtonLink href="/partidos/nuevo?tipo=rival" kind="outline-dark" small>+ Publicar</ButtonLink>}>Busco rival</SectionTitle>
        <Suspense fallback={<Skeleton />}><Rivals /></Suspense>
      </Section>

      <Section dark aria-labelledby="torneos">
        <SectionTitle id="torneos" dark laurels action={<ButtonLink href="/torneos" kind="secondary" small>Todos</ButtonLink>}>Torneos</SectionTitle>
        <Suspense fallback={<Skeleton rows={2} />}><Tournaments /></Suspense>
      </Section>

      <Section aria-labelledby="falta-uno">
        <SectionTitle id="falta-uno" action={<ButtonLink href="/buscar" kind="outline-dark" small>Ver avisos</ButtonLink>}>Me falta uno</SectionTitle>
        <Suspense fallback={<Skeleton />}><Requests /></Suspense>
      </Section>

      <Section dark aria-labelledby="canchas">
        <SectionTitle id="canchas" dark action={<ButtonLink href="/canchas" kind="secondary" small>Ver canchas</ButtonLink>}>Canchas destacadas</SectionTitle>
        <Suspense fallback={<Skeleton rows={2} />}><Complexes /></Suspense>
      </Section>

      <Section className="text-center">
        <Stars className="mb-2" />
        <h2 className="titulo text-2xl">¿Tenés un complejo?</h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-negro/75">Publicá tus canchas, recibí reservas y organizá torneos. Tus clientes te escriben directo por WhatsApp.</p>
        <ButtonLink href="/panel" className="mt-4">Sumar mi complejo</ButtonLink>
      </Section>
    </>
  );
}

async function Upcoming() {
  const matches = await upcomingMatches({ limit: 4 });
  if (!matches.length) return <EmptyState title="No hay partidos agendados" action={<ButtonLink href="/partidos/nuevo">Desafiar a un equipo</ButtonLink>} />;
  return <div className="grid gap-3 md:grid-cols-2">{matches.map((v) => <MatchCard key={v.match.id} v={v} />)}</div>;
}

async function Rivals() {
  const posts = await rivalPosts({ limit: 4 });
  if (!posts.length) return <EmptyState title="Nadie busca rival ahora" action={<ButtonLink href="/partidos/nuevo?tipo=rival">Publicar &quot;Busco rival&quot;</ButtonLink>}>Publicá día y hora, y que se postulen los equipos.</EmptyState>;
  return <div className="grid gap-3 md:grid-cols-2">{posts.map(({ v, applications }) => <MatchCard key={v.match.id} v={v} applications={applications} />)}</div>;
}

async function Tournaments() {
  const cards = (await tournamentCards()).filter((c) => c.tournament.status !== "finalizado");
  const open = cards.filter((c) => c.tournament.status === "inscripcion");
  return (
    <>
      {open.length > 0 && <p className="mb-3 text-sm text-dorado-claro">🏆 {open.length === 1 ? "Hay un torneo" : `Hay ${open.length} torneos`} con inscripción abierta.</p>}
      <div className="grid gap-4 md:grid-cols-2">{cards.map((c) => <TournamentCard key={c.tournament.id} {...c} />)}</div>
    </>
  );
}

async function Requests() {
  const reqs = (await openRequests()).slice(0, 4);
  if (!reqs.length) return <EmptyState title="Ningún equipo busca jugadores ahora" />;
  return (
    <>
      <div className="grid gap-3 md:grid-cols-2">{reqs.map((r) => <RequestCard key={r.request.id} {...r} />)}</div>
      <Divider />
    </>
  );
}

async function Complexes() {
  const cards = (await complexCards()).slice(0, 3);
  return <div className="grid gap-4 md:grid-cols-3">{cards.map((c) => <ComplexCard key={c.complex.id} {...c} />)}</div>;
}
