import { notFound } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import { acceptProposal, rateFairPlay, respondChallenge, saveResult, sendMatchMessage } from "@/app/actions/matches";
import { IconCalendar, IconClock, IconPin, IconTrophy } from "@/components/icons";
import { LiveRefresh } from "@/components/live-refresh";
import { Badge, Button, ButtonLink, Card, Notice, Section, SectionTitle, Skeleton, Stars, TeamCrest } from "@/components/ui";
import { currentUser, list, one } from "@/lib/db";
import { googleCalendarUrl } from "@/lib/calendar";
import { MATCH_STATUS, MODALITIES } from "@/lib/labels";
import { managedTeams, matchViews } from "@/lib/queries";
import { formatWhen, localDate, localTime } from "@/lib/time";

export default function Page(props: PageProps<"/partidos/[id]">) {
  return <Suspense fallback={<Skeleton rows={5} />}><Content {...props} /></Suspense>;
}

const inputDark = "min-h-12 w-full rounded-lg border border-dorado bg-negro-2 px-3 text-blanco";

async function Content({ params, searchParams }: PageProps<"/partidos/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const m = await one("matches", { id });
  if (!m) notFound();
  const [[v], me, goals, cards, profiles] = await Promise.all([
    matchViews([m]), currentUser(), list("match_goals", { match_id: m.id }), list("match_cards", { match_id: m.id }), list("profiles"),
  ]);
  const P = new Map(profiles.map((p) => [p.id, p]));
  const myTeams = me ? await managedTeams(me.id) : [];
  const tournament = v.tournament;
  const side = myTeams.some((t) => t.id === m.home_team_id) ? "home" : m.away_team_id && myTeams.some((t) => t.id === m.away_team_id) ? "away" : null;
  const organizer = Boolean(me && (tournament?.organizer_id === me.id || me.is_admin));
  const canManage = Boolean(side) || organizer;
  const messages = canManage ? (await list("match_messages", { match_id: m.id })).sort((a, b) => a.created_at.localeCompare(b.created_at)) : [];
  const roster = canManage && m.away_team_id ? await list("team_members", { team_id: [m.home_team_id, m.away_team_id], status: "activo" }) : [];
  const ratings = m.status === "jugado" ? await list("fair_play_ratings", { match_id: m.id }) : [];
  const started = m.starts_at <= new Date().toISOString();
  const place = v.complex ? `${v.complex.name} · ${v.field?.name}` : m.venue_text ?? "Cancha a definir";

  return (
    <>
      {canManage && <LiveRefresh table="match_messages" filter={`match_id=eq.${m.id}`} />}
      <div className="bg-negro px-4 pb-8 pt-6 text-center text-blanco">
        <div className="mx-auto max-w-xl">
          {tournament ? <Link href={`/torneos/${tournament.slug}`}><Badge tone="gold"><IconTrophy size={12} /> {tournament.name}{m.round ? ` · Fecha ${m.round}` : ""}</Badge></Link>
            : <Badge tone="light">Amistoso · {MODALITIES[m.modality]}</Badge>}
          <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <Link href={`/equipos/${v.home.slug}`} className="flex flex-col items-center gap-2"><TeamCrest team={v.home} size={64} /><span className="titulo text-lg leading-tight">{v.home.name}</span></Link>
            <div className="titulo text-5xl text-dorado">{m.status === "jugado" ? `${m.home_score} – ${m.away_score}` : "VS"}</div>
            {v.away ? <Link href={`/equipos/${v.away.slug}`} className="flex flex-col items-center gap-2"><TeamCrest team={v.away} size={64} /><span className="titulo text-lg leading-tight">{v.away.name}</span></Link>
              : <div className="flex flex-col items-center gap-2"><span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-dashed border-dorado text-2xl text-dorado">?</span><span className="titulo text-lg">Buscando rival</span></div>}
          </div>
          <Stars className="mt-4" size={10} />
          <p className="mt-2 flex items-center justify-center gap-1 text-dorado-claro"><IconClock size={16} />{formatWhen(m.starts_at)}</p>
          <p className="flex items-center justify-center gap-1 text-dorado-claro"><IconPin size={16} />{v.complex ? <Link href={`/canchas/${v.complex.slug}`} className="underline">{place}</Link> : place}</p>
          <div className="mt-3"><Badge tone={m.status === "confirmado" ? "success" : m.status === "rechazado" || m.status === "cancelado" ? "error" : "gold"}>{MATCH_STATUS[m.status]}</Badge></div>
          {m.status === "confirmado" && (
            <div className="mt-5 grid grid-cols-2 gap-2">
              <a className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-dorado px-3 text-sm font-semibold text-negro" target="_blank" rel="noopener noreferrer"
                href={googleCalendarUrl({ title: `⚽ ${v.home.name} vs ${v.away?.name}`, start: m.starts_at, location: place, details: "Partido organizado en Ledesma Fútbol" })}>
                <IconCalendar size={18} /> Google Calendar
              </a>
              <a className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-dorado px-3 text-sm font-semibold text-dorado" href={`/api/partidos/${m.id}/ics`}>Otro calendario (.ics)</a>
            </div>
          )}
        </div>
      </div>

      <Section>
        <div className="mx-auto max-w-xl space-y-6">
          {sp.nuevo && <Notice tone="success">{m.status === "abierto" ? "Desafío publicado. Cualquier equipo lo puede tomar." : "Desafío enviado. Te avisamos cuando respondan."}</Notice>}
          {sp.resultado && <Notice tone="success">Resultado cargado. Las estadísticas y la tabla ya están actualizadas.</Notice>}
          {sp.error === "resultado" && <Notice tone="error">Cargá los goles de los dos equipos.</Notice>}

          {/* Responder un desafío */}
          {m.status === "propuesto" && side === "away" && (
            <Card>
              <p className="titulo text-xl">{v.home.name} los desafía</p>
              <form action={respondChallenge} className="mt-3 grid grid-cols-2 gap-2">
                <input type="hidden" name="match_id" value={m.id} />
                <Button name="action" value="aceptar" kind="success">Aceptar</Button>
                <Button name="action" value="rechazar" kind="danger">Rechazar</Button>
              </form>
              <p className="mt-2 text-sm text-negro/70">¿Otro horario? Proponelo en la conversación de abajo.</p>
            </Card>
          )}
          {m.status === "propuesto" && side === "home" && <Notice>Esperando que {v.away?.name} responda.</Notice>}
          {m.status === "abierto" && me && myTeams.some((t) => t.id !== m.home_team_id) && (
            <Card>
              <p className="titulo text-xl">Tomar este desafío</p>
              <form action={respondChallenge} className="mt-3 space-y-2">
                <input type="hidden" name="match_id" value={m.id} /><input type="hidden" name="action" value="tomar" />
                <select name="team_id" className="min-h-12 w-full rounded-lg border border-negro/25 bg-blanco px-3" aria-label="Con qué equipo">
                  {myTeams.filter((t) => t.id !== m.home_team_id).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
                <Button full>Aceptar el desafío</Button>
              </form>
            </Card>
          )}
          {!me && m.status === "abierto" && <ButtonLink href={`/ingresar?next=/partidos/${m.id}`} full>Ingresá para tomar el desafío</ButtonLink>}

          {/* Conversación para ponerse de acuerdo */}
          {canManage && m.kind === "amistoso" && m.status !== "jugado" && (
            <Card dark>
              <SectionTitle dark>Conversación</SectionTitle>
              <ul className="mb-4 space-y-2">
                {messages.length === 0 && <li className="text-sm text-dorado-claro">Todavía no hay mensajes.</li>}
                {messages.map((msg) => {
                  const mineMsg = msg.author_id === me?.id;
                  return (
                    <li key={msg.id} className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${mineMsg ? "ml-auto bg-dorado text-negro" : "bg-negro-3"}`}>
                      <p className="text-xs font-bold opacity-75">{P.get(msg.author_id)?.nickname ?? P.get(msg.author_id)?.full_name}</p>
                      <p>{msg.body}</p>
                      {msg.proposed_starts_at && (
                        <div className="mt-1 rounded-lg border border-current/30 p-2">
                          <p className="font-semibold">Propone: {formatWhen(msg.proposed_starts_at)}</p>
                          {!mineMsg && (
                            <form action={acceptProposal} className="mt-1"><input type="hidden" name="message_id" value={msg.id} /><Button kind="success" small>Aceptar horario</Button></form>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
              <form action={sendMatchMessage} className="space-y-2">
                <input type="hidden" name="match_id" value={m.id} />
                <label className="sr-only" htmlFor="body">Mensaje</label>
                <input id="body" name="body" placeholder="Escribí un mensaje…" className={inputDark} />
                <details className="text-sm text-dorado-claro">
                  <summary className="min-h-10 cursor-pointer py-2">Proponer otro horario</summary>
                  <div className="grid grid-cols-2 gap-2">
                    <input aria-label="Día propuesto" type="date" name="date" min={localDate()} defaultValue={localDate(m.starts_at)} className={inputDark} />
                    <input aria-label="Hora propuesta" type="time" name="time" defaultValue={localTime(m.starts_at)} className={inputDark} />
                  </div>
                </details>
                <Button full small>Enviar</Button>
              </form>
            </Card>
          )}

          {/* Cargar resultado */}
          {canManage && v.away && (m.status === "confirmado" || m.status === "jugado") && (started || m.status === "jugado") && (
            <details className="rounded-xl border border-dorado bg-blanco/70" open={m.status === "confirmado"}>
              <summary className="titulo min-h-14 cursor-pointer px-4 py-4 text-xl">{m.status === "jugado" ? "Corregir resultado" : "Cargar resultado"}</summary>
              <form action={saveResult} className="space-y-4 border-t border-dorado/30 p-4">
                <input type="hidden" name="match_id" value={m.id} />
                <div className="grid grid-cols-2 gap-3">
                  {[["home_score", v.home.name, m.home_score], ["away_score", v.away.name, m.away_score]].map(([n, label, val]) => (
                    <label key={n as string} className="block text-center text-sm font-semibold">{label as string}
                      <input name={n as string} type="number" min={0} max={50} required defaultValue={(val as number | null) ?? ""} className="titulo mt-1 block min-h-16 w-full rounded-lg border border-negro/25 bg-blanco text-center text-4xl" />
                    </label>
                  ))}
                </div>
                {[v.home, v.away].map((team) => (
                  <fieldset key={team.id}>
                    <legend className="titulo mb-2 text-lg">{team.name}</legend>
                    <div className="mb-1 grid grid-cols-[1fr_3rem_3rem_5.5rem] gap-1 text-xs font-semibold text-negro/60"><span>Jugó</span><span>Goles</span><span>Asist.</span><span>Tarjeta</span></div>
                    {roster.filter((r) => r.team_id === team.id).map((r) => {
                      const p = P.get(r.player_id);
                      return (
                        <div key={r.player_id} className="mb-1 grid grid-cols-[1fr_3rem_3rem_5.5rem] items-center gap-1">
                          <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name={`present_${r.player_id}`} defaultChecked className="h-5 w-5 accent-[#D4A63A]" />{p?.nickname ?? p?.full_name}</label>
                          <input aria-label={`Goles de ${p?.full_name}`} name={`goals_${r.player_id}`} type="number" min={0} max={20} defaultValue={goals.filter((g) => g.player_id === r.player_id).length || ""} className="min-h-11 rounded border border-negro/25 bg-blanco text-center" />
                          <input aria-label={`Asistencias de ${p?.full_name}`} name={`assists_${r.player_id}`} type="number" min={0} max={20} defaultValue={goals.filter((g) => g.assist_player_id === r.player_id).length || ""} className="min-h-11 rounded border border-negro/25 bg-blanco text-center" />
                          <select aria-label={`Tarjeta de ${p?.full_name}`} name={`card_${r.player_id}`} defaultValue={cards.find((c) => c.player_id === r.player_id)?.color ?? ""} className="min-h-11 rounded border border-negro/25 bg-blanco text-sm">
                            <option value="">—</option><option value="amarilla">Amarilla</option><option value="roja">Roja</option>
                          </select>
                        </div>
                      );
                    })}
                  </fieldset>
                ))}
                <Button full>Guardar resultado</Button>
              </form>
            </details>
          )}

          {/* Goles y tarjetas */}
          {m.status === "jugado" && (goals.length > 0 || cards.length > 0) && (
            <Card>
              <SectionTitle>Goles y tarjetas</SectionTitle>
              <ul className="space-y-1 text-sm">
                {goals.map((g) => (
                  <li key={g.id}>⚽ <b>{P.get(g.player_id ?? "")?.nickname ?? P.get(g.player_id ?? "")?.full_name ?? "Gol"}</b>
                    {g.assist_player_id && <span className="text-negro/60"> (asist. {P.get(g.assist_player_id)?.nickname})</span>} · {g.team_id === m.home_team_id ? v.home.name : v.away?.name}</li>
                ))}
                {cards.map((c) => <li key={c.id}><span className={`mr-1 inline-block h-3.5 w-2.5 rounded-sm ${c.color === "roja" ? "bg-error" : "bg-dorado"}`} />{P.get(c.player_id)?.nickname ?? P.get(c.player_id)?.full_name}</li>)}
              </ul>
            </Card>
          )}

          {/* Fair play */}
          {m.status === "jugado" && m.kind === "amistoso" && (side === "home" || side === "away") && !ratings.some((r) => r.rater_team_id === (side === "home" ? m.home_team_id : m.away_team_id)) && (
            <Card>
              <p className="titulo text-xl">¿Cómo jugó el rival?</p>
              <p className="text-sm text-negro/70">Valoración de fair play (opcional).</p>
              <form action={rateFairPlay} className="mt-3 space-y-2">
                <input type="hidden" name="match_id" value={m.id} />
                <div className="flex gap-2" role="radiogroup" aria-label="Puntaje">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <label key={n} className="flex-1 cursor-pointer">
                      <input type="radio" name="score" value={n} defaultChecked={n === 4} className="peer sr-only" />
                      <span className="flex min-h-12 items-center justify-center rounded-lg border border-negro/25 bg-blanco text-xl peer-checked:border-dorado peer-checked:bg-negro peer-checked:text-dorado">{n} ★</span>
                    </label>
                  ))}
                </div>
                <input name="comment" placeholder="Comentario (opcional)" className="min-h-12 w-full rounded-lg border border-negro/25 bg-blanco px-3" />
                <Button full small>Enviar valoración</Button>
              </form>
            </Card>
          )}
          {ratings.length > 0 && <p className="text-center text-sm text-negro/70">Fair play: {ratings.map((r) => `${r.rated_team_id === m.home_team_id ? v.home.name : v.away?.name} ${"★".repeat(r.score)}`).join(" · ")}</p>}

          {canManage && ["abierto", "propuesto", "confirmado"].includes(m.status) && !started && (
            <form action={respondChallenge}>
              <input type="hidden" name="match_id" value={m.id} />
              <Button name="action" value="cancelar" kind="outline-dark" full small>Cancelar partido</Button>
            </form>
          )}
          {canManage && m.status === "confirmado" && !v.field && (
            <ButtonLink href="/canchas" kind="secondary" full>Reservar cancha para este partido</ButtonLink>
          )}
        </div>
      </Section>
    </>
  );
}
