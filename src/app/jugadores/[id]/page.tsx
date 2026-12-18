import { notFound } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import { AvailabilityList, PlayerHero, WhatsappButton } from "@/components/player";
import { Badge, Card, Section, SectionTitle, Skeleton, TeamCrest } from "@/components/ui";
import { currentUser, one } from "@/lib/db";
import { managedTeams, playerStats, teamsOfPlayer } from "@/lib/queries";
import { invitePlayer } from "@/app/actions/teams";
import { Button } from "@/components/ui";

export default function Page({ params }: PageProps<"/jugadores/[id]">) {
  return <Suspense fallback={<Skeleton rows={4} />}><Content params={params} /></Suspense>;
}

async function Content({ params }: { params: PageProps<"/jugadores/[id]">["params"] }) {
  const { id } = await params;
  const p = await one("profiles", { id });
  if (!p) notFound();
  const [stats, teams, me] = await Promise.all([playerStats(p.id), teamsOfPlayer(p.id), currentUser()]);
  const myTeams = me && me.id !== p.id ? (await managedTeams(me.id)).filter((t) => !teams.some((m) => m.team_id === t.id)) : [];

  return (
    <>
      <PlayerHero p={p} stats={stats} />
      <Section>
        {p.whatsapp && me && me.id !== p.id && (
          <div className="mb-6"><WhatsappButton number={p.whatsapp} text={`Hola ${p.nickname ?? p.full_name.split(" ")[0]}! Te escribo desde Ledesma Fútbol. ¿Te sumás a jugar con nosotros?`} /></div>
        )}
        {myTeams.length > 0 && (
          <Card className="mb-6">
            <p className="titulo mb-2 text-lg">Invitar a mi equipo</p>
            <div className="flex flex-wrap gap-2">
              {myTeams.map((t) => (
                <form key={t.id} action={invitePlayer}>
                  <input type="hidden" name="team_id" value={t.id} />
                  <input type="hidden" name="player_id" value={p.id} />
                  <Button small>+ {t.name}</Button>
                </form>
              ))}
            </div>
          </Card>
        )}
        <SectionTitle>Equipos</SectionTitle>
        {teams.length ? (
          <ul className="mb-6 grid gap-2 sm:grid-cols-2">
            {teams.map((m) => (
              <li key={m.team_id}>
                <Link href={`/equipos/${m.team.slug}`} className="escudo-borde-claro flex min-h-16 items-center gap-3 rounded-xl bg-blanco/70 px-3">
                  <TeamCrest team={m.team} size={40} />
                  <span className="flex-1 font-semibold">{m.team.name}</span>
                  {m.shirt_number && <span className="titulo text-xl text-dorado">#{m.shirt_number}</span>}
                  {m.role === "capitan" && <Badge tone="gold">C</Badge>}
                </Link>
              </li>
            ))}
          </ul>
        ) : <p className="mb-6 text-sm text-negro/70">Sin equipo por ahora.</p>}
        <SectionTitle>Días y horarios para jugar</SectionTitle>
        <AvailabilityList p={p} />
      </Section>
    </>
  );
}
