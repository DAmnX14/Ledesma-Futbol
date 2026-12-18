import { notFound } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import { enrollTeam, finishTournament, generateFixture, manageEntry, nextKnockoutRound } from "@/app/actions/tournaments";
import { CopyLink } from "@/components/copy-link";
import { Laurel } from "@/components/icons";
import { Badge, Button, ButtonLink, Card, Notice, Ribbon, Section, SectionTitle, Skeleton, Stars, TeamCrest } from "@/components/ui";
import { currentUser, list, one } from "@/lib/db";
import { CATEGORIES, FORMATS, MODALITIES, money, TOURNAMENT_STATUS } from "@/lib/labels";
import { managedTeams, tournamentTable } from "@/lib/queries";
import { roundName } from "@/lib/fixture";
import { formatDate, formatWhen } from "@/lib/time";

export default function Page(props: PageProps<"/torneos/[slug]">) {
  return <Suspense fallback={<Skeleton rows={6} />}><Content {...props} /></Suspense>;
}

const MESSAGES: Record<string, [string, "success" | "error"]> = {
  creado: ["Torneo creado. Compartí el enlace para que se inscriban.", "success"],
  inscripto: ["Inscripción enviada. El organizador la tiene que aceptar.", "success"],
  fixture: ["¡Fixture generado! El torneo está en curso.", "success"],
  campeon: ["¡Torneo terminado! Ya hay campeón.", "success"],
};
const ERRORS: Record<string, string> = { cupo: "El torneo ya completó el cupo.", pocos: "Hacen falta al menos 2 equipos aceptados.", pendientes: "Faltan cargar resultados de la ronda.", empate: "Hay partidos empatados: cargá el ganador por penales como un gol más." };

async function Content({ params, searchParams }: PageProps<"/torneos/[slug]">) {
  const { slug } = await params;
  const sp = await searchParams;
  const t = await one("tournaments", { slug });
  if (!t) notFound();
  const [table, entries, me, complex, teams] = await Promise.all([
    tournamentTable(t), list("tournament_teams", { tournament_id: t.id }), currentUser(), t.complex_id ? one("complexes", { id: t.complex_id }) : null, list("teams"),
  ]);
  const T = new Map(teams.map((x) => [x.id, x]));
  const isOrganizer = Boolean(me && (me.id === t.organizer_id || me.is_admin));
  const myTeams = me ? await managedTeams(me.id) : [];
  const enrollable = myTeams.filter((x) => !entries.some((e) => e.team_id === x.id));
  const accepted = entries.filter((e) => e.status === "aceptado");
  const pending = entries.filter((e) => e.status === "pendiente");
  const msg = Object.keys(MESSAGES).find((k) => sp[k]);
  const err = typeof sp.error === "string" ? ERRORS[sp.error] : null;
  const isKnockout = t.format === "eliminacion" || t.format === "grupos_playoffs";
  const groupNames = [...new Set(accepted.map((e) => e.group_name).filter(Boolean))].sort() as string[];
  const champion = t.status === "finalizado"
    ? (isKnockout ? (() => { const f = table.rounds.at(-1)?.matches[0]; return f && f.status === "jugado" ? T.get(f.home_score! > f.away_score! ? f.home_team_id : f.away_team_id!) : undefined; })() : table.standings[0]?.team)
    : undefined;

  return (
    <>
      <div className="bg-negro px-4 pb-8 pt-6 text-center text-blanco">
        <div className="mx-auto max-w-xl">
          <div className="flex items-center justify-center gap-3 text-dorado"><Laurel size={22} /><Stars size={14} /><Laurel size={22} flip /></div>
          <h1 className="titulo mt-2 text-4xl">{t.name}</h1>
          <div className="mt-3 flex flex-wrap justify-center gap-1.5">
            <Badge tone={t.status === "inscripcion" ? "gold" : t.status === "en_curso" ? "success" : "light"}>{TOURNAMENT_STATUS[t.status]}</Badge>
            <Badge tone="light">{MODALITIES[t.modality]}</Badge><Badge tone="light">{CATEGORIES[t.category]}</Badge><Badge tone="light">{FORMATS[t.format]}</Badge>
          </div>
          <dl className="mt-4 grid grid-cols-3 gap-2 text-xs text-dorado-claro">
            <div><dt>Equipos</dt><dd className="titulo text-2xl text-blanco">{accepted.length}/{t.max_teams}</dd></div>
            <div><dt>Inicio</dt><dd className="titulo text-2xl text-blanco">{formatDate(t.starts_on)}</dd></div>
            <div><dt>Inscripción</dt><dd className="titulo text-2xl text-blanco">{t.entry_fee ? money(t.entry_fee) : "Gratis"}</dd></div>
          </dl>
          {complex && <p className="mt-2 text-sm text-dorado-claro">Sede: <Link href={`/canchas/${complex.slug}`} className="underline">{complex.name}</Link></p>}
          {champion && (
            <div className="mt-6">
              <p className="text-sm uppercase tracking-widest text-dorado">Campeón</p>
              <div className="mt-2 flex items-center justify-center gap-3"><Laurel size={26} className="text-dorado" /><TeamCrest team={champion} size={72} /><Laurel size={26} flip className="text-dorado" /></div>
              <Ribbon className="mt-3">{champion.name}</Ribbon>
            </div>
          )}
          <div className="mt-5"><CopyLink path={`/torneos/${t.slug}`} text={`Mirá el torneo ${t.name} en Ledesma Fútbol:`} /></div>
        </div>
      </div>

      {(msg || err || isOrganizer || (t.status === "inscripcion" && (!me || enrollable.length > 0))) && <Section>
        <div className="space-y-4">
          {msg && <Notice tone={MESSAGES[msg][1]}>{MESSAGES[msg][0]}</Notice>}
          {err && <Notice tone="error">{err}</Notice>}

          {t.status === "inscripcion" && enrollable.length > 0 && (
            <Card>
              <p className="titulo text-xl">Inscribir a mi equipo</p>
              <form action={enrollTeam} className="mt-3 flex gap-2">
                <input type="hidden" name="tournament_id" value={t.id} />
                <select name="team_id" aria-label="Equipo" className="min-h-12 flex-1 rounded-lg border border-negro/25 bg-blanco px-3">{enrollable.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
                <Button>Inscribir</Button>
              </form>
            </Card>
          )}
          {t.status === "inscripcion" && !me && <ButtonLink href={`/ingresar?next=/torneos/${t.slug}`} full>Ingresá para inscribir a tu equipo</ButtonLink>}

          {isOrganizer && (
            <Card dark>
              <SectionTitle dark>Organización</SectionTitle>
              {pending.length > 0 && <p className="mb-2 text-sm text-dorado-claro">Inscripciones por aceptar:</p>}
              <ul className="mb-4 space-y-2">
                {[...pending, ...accepted].map((e) => {
                  const team = T.get(e.team_id);
                  if (!team) return null;
                  return (
                    <li key={e.team_id} className="flex flex-wrap items-center gap-2 rounded-lg bg-negro-2 p-2">
                      <TeamCrest team={team} size={28} /><span className="flex-1 font-semibold">{team.name}</span>
                      <form action={manageEntry} className="flex gap-1">
                        <input type="hidden" name="tournament_id" value={t.id} /><input type="hidden" name="team_id" value={e.team_id} />
                        {e.status === "pendiente" && <><Button name="action" value="aceptar" kind="success" small>Aceptar</Button><Button name="action" value="rechazar" kind="danger" small>Rechazar</Button></>}
                        <Button name="action" value="pago" kind={e.paid ? "success" : "secondary"} small>{e.paid ? "Pagó ✓" : "Marcar pago"}</Button>
                      </form>
                    </li>
                  );
                })}
              </ul>
              {t.status === "inscripcion" && (
                <form action={generateFixture}><input type="hidden" name="tournament_id" value={t.id} />
                  <Button full disabled={accepted.length < 2}>Generar fixture y empezar ({accepted.length} equipos)</Button></form>
              )}
              {t.status === "en_curso" && isKnockout && (
                <form action={nextKnockoutRound}><input type="hidden" name="tournament_id" value={t.id} />
                  <Button full>{t.format === "grupos_playoffs" && !table.rounds.some((r) => r.matches.some((m) => !m.group_name)) ? "Armar playoffs" : "Armar siguiente ronda"}</Button></form>
              )}
              {t.status === "en_curso" && t.format === "liga" && (
                <form action={finishTournament}><input type="hidden" name="tournament_id" value={t.id} /><Button kind="secondary" full>Dar por terminado</Button></form>
              )}
              <p className="mt-2 text-xs text-dorado-claro">Los resultados se cargan desde cada partido del fixture; la tabla se actualiza sola.</p>
            </Card>
          )}
        </div>
      </Section>}

      {table.standings.length > 0 && (t.format !== "eliminacion") && (
        <Section dark aria-labelledby="tabla">
          <SectionTitle dark laurels id="tabla">Tabla de posiciones</SectionTitle>
          {(groupNames.length ? groupNames : [null]).map((g) => (
            <div key={g ?? "liga"} className="mb-6">
              {g && <p className="titulo mb-2 text-xl text-dorado">Grupo {g}</p>}
              <div className="overflow-x-auto rounded-xl border border-dorado">
                <table className="w-full text-sm">
                  <thead className="bg-dorado text-negro">
                    <tr className="titulo text-base">{["#", "Equipo", "PJ", "G", "E", "P", "DG", "Pts"].map((h) => <th key={h} scope="col" className={`px-2 py-2 ${h === "Equipo" ? "text-left" : "text-center"}`}>{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {table.standings.filter((s) => !g || accepted.find((e) => e.team_id === s.team.id)?.group_name === g).map((s, i) => (
                      <tr key={s.team.id} className={`border-t border-dorado/20 ${i === 0 ? "bg-dorado/10" : ""}`}>
                        <td className="titulo px-2 py-2 text-center text-dorado">{i + 1}</td>
                        <td className="px-2 py-2"><Link href={`/equipos/${s.team.slug}`} className="flex items-center gap-2 font-semibold"><TeamCrest team={s.team} size={24} />{s.team.name}</Link></td>
                        {[s.played, s.won, s.drawn, s.lost, s.diff > 0 ? `+${s.diff}` : s.diff].map((v, k) => <td key={k} className="px-2 py-2 text-center">{v}</td>)}
                        <td className="titulo px-2 py-2 text-center text-lg text-dorado">{s.points}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </Section>
      )}

      {table.rounds.length > 0 && (
        <Section aria-labelledby="fixture">
          <SectionTitle id="fixture">Fixture</SectionTitle>
          <div className="grid gap-4 md:grid-cols-2">
            {table.rounds.map(({ round, matches }) => {
              const ko = matches.every((m) => !m.group_name) && isKnockout;
              return (
                <div key={round}>
                  <div className="mb-2 flex justify-center"><Ribbon className="text-sm">{ko ? roundName(matches.length * 2) : `Fecha ${round}`}</Ribbon></div>
                  <ul className="space-y-2">
                    {matches.map((m) => {
                      const h = T.get(m.home_team_id), a = m.away_team_id ? T.get(m.away_team_id) : undefined;
                      return (
                        <li key={m.id}>
                          <Link href={`/partidos/${m.id}`} className="escudo-borde-claro grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-xl bg-blanco/70 p-2 text-sm hover:bg-blanco">
                            <span className="flex items-center justify-end gap-1.5 text-right font-semibold">{h?.name}{h && <TeamCrest team={h} size={22} />}</span>
                            <span className={`titulo min-w-16 rounded px-2 py-1 text-center ${m.status === "jugado" ? "bg-negro text-dorado" : "text-xs text-negro/60"}`}>
                              {m.status === "jugado" ? `${m.home_score} - ${m.away_score}` : formatWhen(m.starts_at).replace(" · ", " ")}
                            </span>
                            <span className="flex items-center gap-1.5 font-semibold">{a && <TeamCrest team={a} size={22} />}{a?.name}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        </Section>
      )}

      {(table.scorers.length > 0 || table.defense.length > 0) && (
        <Section dark>
          <div className="grid gap-8 md:grid-cols-3">
            <div>
              <SectionTitle dark laurels>Goleadores</SectionTitle>
              <ol className="space-y-1.5">
                {table.scorers.map((s, i) => (
                  <li key={s.profile.id} className="flex items-center gap-2 rounded-lg bg-negro-2 px-3 py-2">
                    <span className={`titulo w-6 text-center ${i === 0 ? "text-dorado" : "text-dorado-claro"}`}>{i + 1}</span>
                    <Link href={`/jugadores/${s.profile.id}`} className="flex-1"><span className="font-semibold">{s.profile.nickname ?? s.profile.full_name}</span><span className="block text-xs text-dorado-claro">{s.team?.name}</span></Link>
                    <span className="titulo text-2xl text-dorado">{s.goals}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div>
              <SectionTitle dark>Valla menos vencida</SectionTitle>
              <ol className="space-y-1.5">
                {table.defense.map((s, i) => (
                  <li key={s.team.id} className="flex items-center gap-2 rounded-lg bg-negro-2 px-3 py-2">
                    <span className="titulo w-6 text-center text-dorado">{i + 1}</span><TeamCrest team={s.team} size={24} />
                    <span className="flex-1 font-semibold">{s.team.name}</span>
                    <span className="text-sm text-dorado-claro">{s.ga} goles en {s.played} PJ</span>
                  </li>
                ))}
              </ol>
            </div>
            <div>
              <SectionTitle dark>Tarjetas y sanciones</SectionTitle>
              {table.cards.length === 0 && <p className="text-sm text-dorado-claro">Sin tarjetas.</p>}
              <ul className="space-y-1.5">
                {table.cards.map((c) => (
                  <li key={c.id} className="flex items-center gap-2 rounded-lg bg-negro-2 px-3 py-2 text-sm">
                    <span className={`inline-block h-4 w-3 rounded-sm ${c.color === "roja" ? "bg-error" : "bg-dorado"}`} aria-label={`Tarjeta ${c.color}`} />
                    <span className="flex-1">{c.profile?.nickname ?? c.profile?.full_name} <span className="text-dorado-claro">· {c.team?.name}</span></span>
                    {c.color === "roja" && <Badge tone="error">1 fecha</Badge>}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Section>
      )}

      {t.rules && (
        <Section>
          <SectionTitle>Reglamento</SectionTitle>
          <Card><p className="whitespace-pre-line text-sm leading-relaxed">{t.rules}</p></Card>
        </Section>
      )}
    </>
  );
}
