import { notFound } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import { invitePlayer, removeMember, requestJoin, respondMembership } from "@/app/actions/teams";
import { MatchCard } from "@/components/cards";
import { CopyLink } from "@/components/copy-link";
import { Avatar, Badge, Button, ButtonLink, Card, EmptyState, Notice, Section, SectionTitle, Skeleton, Stars, Stat, TeamCrest } from "@/components/ui";
import { currentUser, list, teamInviteCode } from "@/lib/db";
import { CATEGORIES, MODALITIES, POSITIONS } from "@/lib/labels";
import { teamDetail } from "@/lib/queries";
import { TeamForm } from "../team-form";

export default function Page(props: PageProps<"/equipos/[slug]">) {
  return <Suspense fallback={<Skeleton rows={5} />}><Content {...props} /></Suspense>;
}

async function Content({ params, searchParams }: PageProps<"/equipos/[slug]">) {
  const { slug } = await params;
  const sp = await searchParams;
  const [detail, me] = await Promise.all([teamDetail(slug), currentUser()]);
  if (!detail) notFound();
  const { team, roster, record, upcoming, history, scorers } = detail;
  const active = roster.filter((m) => m.status === "activo");
  const requests = roster.filter((m) => m.status === "solicitado");
  const invited = roster.filter((m) => m.status === "invitado");
  const mine = me ? roster.find((m) => m.player_id === me.id) : undefined;
  const isManager = Boolean(me && (team.captain_id === me.id || (mine?.status === "activo" && mine.role !== "jugador")));
  const inviteCode = isManager && me ? await teamInviteCode(team.id, me.id) : null;
  const q = typeof sp.invitar === "string" ? sp.invitar.trim().toLowerCase() : "";
  const candidates = isManager && q
    ? (await list("profiles")).filter((p) => !roster.some((m) => m.player_id === p.id) && (p.full_name.toLowerCase().includes(q) || (p.nickname ?? "").toLowerCase().includes(q))).slice(0, 8)
    : [];

  return (
    <>
      <div className="bg-negro px-4 pb-6 pt-6 text-blanco">
        <div className="mx-auto max-w-3xl text-center">
          <div className="flex justify-center"><TeamCrest team={team} size={96} /></div>
          <Stars className="mt-3" size={12} />
          <h1 className="titulo mt-1 text-4xl">{team.name}</h1>
          <p className="text-dorado-claro">{team.neighborhood}</p>
          <div className="mt-2 flex justify-center gap-1.5"><Badge tone="gold">{MODALITIES[team.modality]}</Badge><Badge tone="light">{CATEGORIES[team.category]}</Badge></div>
          {team.description && <p className="mx-auto mt-3 max-w-md text-sm text-dorado-claro/90">{team.description}</p>}
          <div className="mt-5 grid grid-cols-4 gap-2">
            <Stat dark label="PJ" value={record.played} /><Stat dark label="G" value={record.won} /><Stat dark label="E" value={record.drawn} /><Stat dark label="P" value={record.lost} />
          </div>
          <p className="mt-2 text-sm text-dorado-claro">Goles: {record.gf} a favor · {record.ga} en contra</p>
          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            {me && !mine && (
              <form action={requestJoin}><input type="hidden" name="team_id" value={team.id} /><Button full>Pedir unirme</Button></form>
            )}
            {!me && <ButtonLink href={`/ingresar?next=/equipos/${team.slug}`} full>Ingresá para unirte</ButtonLink>}
            {mine?.status === "solicitado" && <p className="rounded-lg border border-dorado px-3 py-3 text-sm text-dorado-claro">Tu pedido está pendiente. El capitán te va a responder.</p>}
            {me && !isManager && <ButtonLink href={`/partidos/nuevo?rival=${team.slug}`} kind="secondary" full>Desafiar</ButtonLink>}
            {isManager && <ButtonLink href={`/partidos/nuevo?equipo=${team.slug}`} full>Buscar rival</ButtonLink>}
            {isManager && <ButtonLink href={`/buscar/nuevo?equipo=${team.slug}`} kind="secondary" full>Publicar &quot;Me falta uno&quot;</ButtonLink>}
          </div>
        </div>
      </div>

      {(sp.creado || sp.unido) && (
        <div className="mx-auto max-w-3xl px-4 pt-4">
          <Notice tone="success">{sp.creado ? "¡Equipo creado! Ahora invitá a tus jugadores." : "¡Listo! Ya sos parte del plantel."}</Notice>
        </div>
      )}

      {isManager && (
        <Section className="pb-0">
          <Card>
            <SectionTitle>Administrar plantel</SectionTitle>
            {requests.length > 0 && (
              <div className="mb-4 space-y-2">
                <p className="text-sm font-semibold">Quieren sumarse</p>
                {requests.map((m) => (
                  <div key={m.player_id} className="flex items-center gap-3 rounded-lg bg-blanco p-2">
                    <Avatar name={m.profile.full_name} src={m.profile.avatar_url} size={36} />
                    <Link href={`/jugadores/${m.player_id}`} className="flex-1 font-semibold">{m.profile.nickname ?? m.profile.full_name}</Link>
                    <form action={respondMembership} className="flex gap-1">
                      <input type="hidden" name="team_id" value={team.id} /><input type="hidden" name="player_id" value={m.player_id} />
                      <Button name="accept" value="1" kind="success" small>Aceptar</Button>
                      <Button name="accept" value="0" kind="outline-dark" small>Rechazar</Button>
                    </form>
                  </div>
                ))}
              </div>
            )}
            <p className="mb-2 text-sm font-semibold">Invitar con enlace</p>
            {inviteCode && <CopyLink path={`/unirse/${inviteCode}`} text={`Sumate a ${team.name} en Ledesma Fútbol:`} />}
            <form className="mt-4 flex gap-2" role="search">
              <input name="invitar" defaultValue={q} placeholder="Buscar jugador por nombre o apodo" aria-label="Buscar jugador para invitar" className="min-h-12 flex-1 rounded-lg border border-negro/25 bg-blanco px-3" />
              <button className="min-h-12 rounded-lg bg-negro px-4 font-semibold text-dorado">Buscar</button>
            </form>
            {q && (
              <ul className="mt-2 space-y-1">
                {candidates.length === 0 && <li className="text-sm text-negro/60">No encontramos jugadores con “{q}”.</li>}
                {candidates.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 rounded-lg bg-blanco p-2">
                    <Avatar name={p.full_name} src={p.avatar_url} size={32} />
                    <span className="flex-1 text-sm"><b>{p.nickname ?? p.full_name}</b>{p.position && ` · ${POSITIONS[p.position]}`}</span>
                    <form action={invitePlayer}><input type="hidden" name="team_id" value={team.id} /><input type="hidden" name="player_id" value={p.id} /><Button small>Invitar</Button></form>
                  </li>
                ))}
              </ul>
            )}
            {invited.length > 0 && <p className="mt-3 text-sm text-negro/70">Invitaciones enviadas: {invited.map((m) => m.profile.nickname ?? m.profile.full_name).join(", ")}</p>}
            <details className="mt-4">
              <summary className="min-h-12 cursor-pointer py-3 font-semibold">Editar datos del equipo</summary>
              <TeamForm team={team} userId={me!.id} />
            </details>
          </Card>
        </Section>
      )}

      <Section>
        <SectionTitle>Plantel</SectionTitle>
        <ul className="grid gap-2 sm:grid-cols-2">
          {active.map((m) => (
            <li key={m.player_id} className="escudo-borde-claro flex items-center gap-3 rounded-xl bg-blanco/70 p-2 pr-3">
              <span className="titulo w-8 text-center text-xl text-dorado">{m.shirt_number ?? "–"}</span>
              <Avatar name={m.profile.full_name} src={m.profile.avatar_url} size={40} />
              <Link href={`/jugadores/${m.player_id}`} className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{m.profile.nickname ?? m.profile.full_name}</span>
                <span className="block text-xs text-negro/60">{m.profile.position ? POSITIONS[m.profile.position] : "Jugador"}</span>
              </Link>
              {m.role === "capitan" && <Badge tone="gold">Capitán</Badge>}
              {m.role === "delegado" && <Badge tone="dark">Delegado</Badge>}
              {((isManager && m.player_id !== team.captain_id) || (me?.id === m.player_id && m.player_id !== team.captain_id)) && (
                <form action={removeMember}>
                  <input type="hidden" name="team_id" value={team.id} /><input type="hidden" name="player_id" value={m.player_id} />
                  <button className="min-h-10 px-2 text-xs font-semibold text-error underline">{me?.id === m.player_id ? "Salir" : "Quitar"}</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      </Section>

      <Section dark>
        <SectionTitle dark>Próximos partidos</SectionTitle>
        {upcoming.length ? <div className="grid gap-3 md:grid-cols-2">{upcoming.map((v) => <MatchCard key={v.match.id} v={v} dark />)}</div>
          : <p className="text-dorado-claro">No tiene partidos agendados.</p>}
      </Section>

      <Section>
        <div className="grid gap-8 md:grid-cols-[2fr_1fr]">
          <div>
            <SectionTitle>Historial</SectionTitle>
            {history.length ? <div className="space-y-3">{history.map((v) => <MatchCard key={v.match.id} v={v} />)}</div> : <EmptyState title="Todavía no jugó partidos" />}
          </div>
          <div>
            <SectionTitle laurels>Goleadores</SectionTitle>
            <ol className="space-y-2">
              {scorers.map((s, i) => (
                <li key={s.profile.id} className="flex items-center gap-2 rounded-lg bg-blanco/70 p-2">
                  <span className="titulo w-6 text-center text-dorado">{i + 1}</span>
                  <span className="flex-1 font-semibold">{s.profile.nickname ?? s.profile.full_name}</span>
                  <span className="titulo text-xl">{s.goals}</span>
                </li>
              ))}
              {!scorers.length && <li className="text-sm text-negro/60">Sin goles registrados.</li>}
            </ol>
          </div>
        </div>
      </Section>
    </>
  );
}
