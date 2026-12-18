import Link from "next/link";
import Image from "next/image";
import type { MatchView } from "@/lib/queries";
import type { Complex, Field, PlayerRequest, Team, Tournament } from "@/lib/types";
import { CATEGORIES, MATCH_STATUS, MODALITIES, POSITIONS, LEVELS, SERVICES, money, TOURNAMENT_STATUS, FORMATS } from "@/lib/labels";
import { formatDate, formatDay, formatWhen, localDate } from "@/lib/time";
import { IconClock, IconPin, IconTrophy, IconUsers, Laurel } from "./icons";
import { Badge, Stars, TeamCrest } from "./ui";

export function MatchCard({ v, dark = false, applications }: { v: MatchView; dark?: boolean; applications?: number }) {
  const { match: m, home, away, complex, field, tournament } = v;
  const played = m.status === "jugado";
  const d = formatDay(localDate(m.starts_at));
  return (
    <Link href={`/partidos/${m.id}`} className={`flex gap-3 rounded-xl p-3 transition-colors ${dark ? "escudo-borde bg-negro-2 text-blanco hover:bg-negro-3" : "escudo-borde-claro bg-blanco/70 hover:bg-blanco"}`}>
      <div className={`flex w-14 shrink-0 flex-col items-center justify-center rounded-lg ${dark ? "bg-dorado text-negro" : "bg-negro text-dorado"}`}>
        <span className="text-[11px] font-bold uppercase">{d.dow}</span>
        <span className="titulo text-2xl">{d.day}</span>
        <span className="text-[11px] font-semibold uppercase">{d.month}</span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex flex-wrap items-center gap-1.5">
          {tournament ? <Badge tone="gold"><IconTrophy size={12} /> {tournament.name}{m.round ? ` · F${m.round}` : ""}</Badge> : <Badge tone={dark ? "light" : "dark"}>Amistoso</Badge>}
          {m.status !== "confirmado" && !played && <Badge tone={m.status === "abierto" ? "gold" : "light"}>{MATCH_STATUS[m.status]}</Badge>}
        </div>
        <div className="flex items-center gap-2">
          <TeamCrest team={home} size={26} />
          <span className="truncate font-semibold">{home.name}</span>
          {played && <span className="titulo ml-auto text-xl text-dorado">{m.home_score}</span>}
        </div>
        <div className="mt-1 flex items-center gap-2">
          {away ? <TeamCrest team={away} size={26} /> : <span className="inline-flex h-[26px] w-[26px] items-center justify-center rounded-full border border-dashed border-dorado text-dorado">?</span>}
          <span className="truncate font-semibold">{away ? away.name : "Buscando rival"}</span>
          {played && <span className="titulo ml-auto text-xl text-dorado">{m.away_score}</span>}
        </div>
        <p className={`mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs ${dark ? "text-dorado-claro" : "text-negro/70"}`}>
          <span className="inline-flex items-center gap-1"><IconClock size={14} />{formatWhen(m.starts_at)}</span>
          <span className="inline-flex items-center gap-1"><IconPin size={14} />{complex ? `${complex.name}${field ? ` · ${field.name.split("·")[0].trim()}` : ""}` : m.venue_text ?? "A definir"}</span>
        </p>
        {m.status === "abierto" && m.notes && <p className={`mt-1 line-clamp-2 text-sm ${dark ? "text-blanco/85" : "text-negro/85"}`}>{m.notes}</p>}
        {applications !== undefined && (
          <p className={`mt-1.5 text-sm font-semibold ${dark ? "text-dorado" : "text-negro"}`}>
            {applications === 0 ? "Sé el primero en postularte →" : `${applications} ${applications === 1 ? "equipo postulado" : "equipos postulados"} · Postulate →`}
          </p>
        )}
      </div>
    </Link>
  );
}

export function ComplexCard({ complex, fields, minPrice }: { complex: Complex; fields: Field[]; minPrice: number | null }) {
  const types = [...new Set(fields.map((f) => MODALITIES[f.modality]))];
  return (
    <Link href={`/canchas/${complex.slug}`} className="escudo-borde block overflow-hidden rounded-xl bg-negro text-blanco transition-transform hover:-translate-y-0.5">
      <div className="relative flex h-32 items-center justify-center bg-negro-2" style={complex.photos[0] ? { backgroundImage: `url(${complex.photos[0]})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}>
        {!complex.photos[0] && <FieldDrawing />}
        {complex.is_featured && <Badge tone="gold" className="absolute left-3 top-3">★ Destacado</Badge>}
      </div>
      <div className="p-4">
        <h3 className="titulo text-xl">{complex.name}</h3>
        <p className="mt-0.5 flex items-center gap-1 text-sm text-dorado-claro"><IconPin size={14} />{complex.address}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {types.map((t) => <Badge key={t} tone="light">{t}</Badge>)}
          {fields.some((f) => f.is_covered) && <Badge tone="light">Techada</Badge>}
        </div>
        <p className="mt-2 text-xs text-dorado-claro/90">{complex.services.map((s) => SERVICES[s] ?? s).join(" · ")}</p>
        {minPrice != null && <p className="mt-3 text-sm">Desde <span className="titulo text-xl text-dorado">{money(minPrice)}</span> /hora</p>}
      </div>
    </Link>
  );
}

/** Dibujo de cancha en líneas doradas para complejos sin fotos. */
export function FieldDrawing({ className = "h-24 w-40" }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 96" className={`${className} text-dorado/70`} aria-hidden>
      <g fill="none" stroke="currentColor" strokeWidth="1.5">
        <rect x="4" y="4" width="152" height="88" rx="2" />
        <path d="M80 4v88" /><circle cx="80" cy="48" r="14" />
        <rect x="4" y="26" width="22" height="44" /><rect x="134" y="26" width="22" height="44" />
      </g>
      <circle cx="80" cy="48" r="2" fill="currentColor" />
    </svg>
  );
}

export function TournamentCard({ tournament: t, teams, complex }: { tournament: Tournament; teams: number; complex: Complex | null }) {
  const open = t.status === "inscripcion";
  return (
    <Link href={`/torneos/${t.slug}`} className="escudo-borde block rounded-xl bg-negro p-4 text-blanco transition-transform hover:-translate-y-0.5">
      <div className="flex items-center justify-center gap-2 text-dorado">
        <Laurel size={16} /><Stars size={12} /><Laurel size={16} flip />
      </div>
      <h3 className="titulo mt-2 text-center text-2xl">{t.name}</h3>
      <div className="mt-2 flex flex-wrap justify-center gap-1.5">
        <Badge tone={open ? "gold" : t.status === "en_curso" ? "success" : "light"}>{TOURNAMENT_STATUS[t.status]}</Badge>
        <Badge tone="light">{MODALITIES[t.modality]}</Badge>
        <Badge tone="light">{CATEGORIES[t.category]}</Badge>
      </div>
      <dl className="mt-3 grid grid-cols-3 gap-2 text-center text-xs text-dorado-claro">
        <div><dt>Equipos</dt><dd className="titulo text-lg text-blanco">{teams}/{t.max_teams}</dd></div>
        <div><dt>Inicio</dt><dd className="titulo text-lg text-blanco">{formatDate(t.starts_on)}</dd></div>
        <div><dt>Inscripción</dt><dd className="titulo text-lg text-blanco">{t.entry_fee ? money(t.entry_fee) : "Gratis"}</dd></div>
      </dl>
      <p className="mt-2 text-center text-xs text-dorado-claro/80">{FORMATS[t.format]}{complex ? ` · ${complex.name}` : ""}</p>
    </Link>
  );
}

export function RequestCard({ request: r, team, complex, applicants }: { request: PlayerRequest; team: Team; complex: Complex | null; applicants: number }) {
  return (
    <Link href={`/buscar/avisos/${r.id}`} className="escudo-borde-claro flex gap-3 rounded-xl bg-blanco/70 p-3 hover:bg-blanco">
      <TeamCrest team={team} size={44} />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-negro/60">{team.name}</p>
        <p className="titulo text-lg">
          {r.needed > 1 ? `Faltan ${r.needed}` : "Falta uno"}{r.position ? ` · ${POSITIONS[r.position]}` : ""}
        </p>
        <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-negro/70">
          <span className="inline-flex items-center gap-1"><IconClock size={14} />{formatWhen(r.starts_at)}</span>
          <span className="inline-flex items-center gap-1"><IconPin size={14} />{complex?.name ?? r.venue_text ?? r.zone}</span>
        </p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          <Badge tone="dark">{MODALITIES[r.modality]}</Badge>
          {r.level && <Badge tone="light">{LEVELS[r.level]}</Badge>}
          {applicants > 0 && <Badge tone="light"><IconUsers size={12} /> {applicants} postulado{applicants > 1 ? "s" : ""}</Badge>}
        </div>
      </div>
    </Link>
  );
}

export function BigLogo() {
  return <Image src="/brand/logo.png" alt="Escudo de Ledesma Fútbol" width={800} height={737} priority className="mx-auto h-auto w-56 drop-shadow-[0_8px_24px_rgba(212,166,58,0.25)] sm:w-72" />;
}
