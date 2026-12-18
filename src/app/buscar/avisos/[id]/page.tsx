import { notFound } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import { applyToRequest, closeRequest, respondApplication, withdrawApplication } from "@/app/actions/requests";
import { IconClock, IconPin } from "@/components/icons";
import { WhatsappButton } from "@/components/player";
import { Avatar, Badge, Button, ButtonLink, Card, Notice, PageHeader, Section, SectionTitle, Skeleton, TeamCrest } from "@/components/ui";
import { currentUser, list, one } from "@/lib/db";
import { LEVELS, MODALITIES, POSITIONS } from "@/lib/labels";
import { managedTeams } from "@/lib/queries";
import { formatWhen } from "@/lib/time";

export default function Page({ params }: PageProps<"/buscar/avisos/[id]">) {
  return (
    <>
      <PageHeader title="Aviso" back="/buscar" />
      <Suspense fallback={<Skeleton rows={4} />}><Content params={params} /></Suspense>
    </>
  );
}

async function Content({ params }: { params: PageProps<"/buscar/avisos/[id]">["params"] }) {
  const { id } = await params;
  const r = await one("player_requests", { id });
  if (!r) notFound();
  const [team, me, field] = await Promise.all([one("teams", { id: r.team_id }), currentUser(), r.field_id ? one("fields", { id: r.field_id }) : null]);
  if (!team) notFound();
  const complex = field ? await one("complexes", { id: field.complex_id }) : null;
  const isManager = me ? (await managedTeams(me.id)).some((t) => t.id === team.id) : false;
  const apps = await list("player_request_applications", { request_id: r.id }); // RLS: el capitán ve todas, el jugador la suya
  const mine = me ? apps.find((a) => a.player_id === me.id) : undefined;
  const P = new Map((await list("profiles")).map((p) => [p.id, p]));
  const captain = P.get(team.captain_id);

  return (
    <Section>
      <div className="mx-auto max-w-xl space-y-5">
        <Card dark>
          <div className="flex items-center gap-3">
            <TeamCrest team={team} size={56} />
            <div><Link href={`/equipos/${team.slug}`} className="text-sm text-dorado-claro underline">{team.name}</Link>
              <h2 className="titulo text-3xl">{r.needed > 1 ? `Faltan ${r.needed}` : "Falta uno"}{r.position ? ` · ${POSITIONS[r.position]}` : ""}</h2></div>
          </div>
          <p className="mt-3 flex items-center gap-1 text-dorado-claro"><IconClock size={16} />{formatWhen(r.starts_at)}</p>
          <p className="flex items-center gap-1 text-dorado-claro"><IconPin size={16} />{complex ? <Link href={`/canchas/${complex.slug}`} className="underline">{complex.name} · {field?.name}</Link> : r.venue_text ?? r.zone}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <Badge tone="gold">{MODALITIES[r.modality]}</Badge>
            {r.level && <Badge tone="light">{LEVELS[r.level]}</Badge>}
            {r.status !== "abierto" && <Badge tone="success">{r.status === "cubierto" ? "Cubierto" : "Cerrado"}</Badge>}
          </div>
          {r.notes && <p className="mt-3">{r.notes}</p>}
        </Card>

        {!me && r.status === "abierto" && <ButtonLink href={`/ingresar?next=/buscar/avisos/${r.id}`} full>Ingresá para postularte</ButtonLink>}
        {me && !isManager && r.status === "abierto" && !mine && (
          <form action={applyToRequest} className="space-y-2">
            <input type="hidden" name="request_id" value={r.id} />
            <input name="message" placeholder="Mensaje para el capitán (opcional)" aria-label="Mensaje para el capitán" className="min-h-12 w-full rounded-lg border border-negro/25 bg-blanco px-3" />
            <Button full>¡Me sumo!</Button>
          </form>
        )}
        {mine && (
          <Card>
            <p className="font-semibold">
              {mine.status === "pendiente" ? "Te postulaste. El capitán te va a responder." : mine.status === "aceptada" ? "¡Te aceptaron! Nos vemos en la cancha." : "Esta vez no quedaste."}
            </p>
            {mine.status === "aceptada" && captain?.whatsapp && <div className="mt-3"><WhatsappButton number={captain.whatsapp} text={`Hola! Soy ${me?.nickname ?? me?.full_name}, me aceptaron para jugar con ${team.name}.`} label="Hablar con el capitán" /></div>}
            {mine.status === "pendiente" && <form action={withdrawApplication} className="mt-2"><input type="hidden" name="request_id" value={r.id} /><Button kind="outline-dark" small>Retirar postulación</Button></form>}
          </Card>
        )}

        {isManager && (
          <div>
            <SectionTitle>Postulados ({apps.length})</SectionTitle>
            {apps.length === 0 && <p className="text-sm text-negro/70">Todavía nadie se postuló. <Link href={`/jugadores?posicion=${r.position ?? ""}`} className="font-semibold underline decoration-dorado">Buscá jugadores disponibles</Link>.</p>}
            <ul className="space-y-2">
              {apps.map((a) => {
                const p = P.get(a.player_id);
                if (!p) return null;
                return (
                  <li key={a.player_id} className="escudo-borde-claro rounded-xl bg-blanco/70 p-3">
                    <Link href={`/jugadores/${p.id}`} className="flex items-center gap-3">
                      <Avatar name={p.full_name} src={p.avatar_url} />
                      <div className="flex-1"><p className="font-semibold">{p.nickname ?? p.full_name}</p>
                        <p className="text-xs text-negro/60">{p.position && POSITIONS[p.position]}{p.level && ` · ${LEVELS[p.level]}`}{p.zone && ` · ${p.zone}`}</p></div>
                      <Badge tone={a.status === "aceptada" ? "success" : a.status === "rechazada" ? "error" : "gold"}>{a.status}</Badge>
                    </Link>
                    {a.message && <p className="mt-2 text-sm">“{a.message}”</p>}
                    {a.status === "pendiente" && (
                      <form action={respondApplication} className="mt-2 grid grid-cols-2 gap-2">
                        <input type="hidden" name="request_id" value={r.id} /><input type="hidden" name="player_id" value={p.id} />
                        <Button name="accept" value="1" kind="success" small>Aceptar</Button>
                        <Button name="accept" value="0" kind="danger" small>Rechazar</Button>
                      </form>
                    )}
                    {a.status === "aceptada" && p.whatsapp && <div className="mt-2"><WhatsappButton number={p.whatsapp} text={`Hola ${p.nickname ?? ""}! Te aceptamos para jugar con ${team.name} ${formatWhen(r.starts_at)}.`} label="Avisarle por WhatsApp" /></div>}
                  </li>
                );
              })}
            </ul>
            {r.status === "abierto" && <form action={closeRequest} className="mt-4"><input type="hidden" name="request_id" value={r.id} /><Button kind="outline-dark" full small>Cerrar aviso</Button></form>}
            {r.status === "cubierto" && <div className="mt-4"><Notice tone="success">¡Equipo completo!</Notice></div>}
          </div>
        )}
      </div>
    </Section>
  );
}
