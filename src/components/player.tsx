import type { Profile } from "@/lib/types";
import { FEET, LEVELS, POSITIONS, whatsappLink } from "@/lib/labels";
import { age, dayShort } from "@/lib/time";
import { IconPin, IconWhatsapp } from "./icons";
import { Avatar, Badge, Stars, Stat } from "./ui";

export function PlayerHero({ p, stats }: { p: Profile; stats: { played: number; goals: number; assists: number } }) {
  const years = age(p.birth_date);
  return (
    <div className="bg-negro px-4 pb-6 pt-6 text-blanco">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center gap-4">
          <Avatar name={p.full_name} src={p.avatar_url} size={84} />
          <div className="min-w-0">
            <Stars size={10} className="mb-1 flex" />
            <h1 className="titulo text-3xl">{p.nickname ?? p.full_name.split(" ")[0]}</h1>
            <p className="text-sm text-dorado-claro">{p.full_name}{years ? ` · ${years} años` : ""}</p>
            {p.zone && <p className="mt-0.5 flex items-center gap-1 text-sm text-dorado-claro"><IconPin size={14} />{p.zone}</p>}
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {p.position && <Badge tone="gold">{POSITIONS[p.position]}</Badge>}
          {p.level && <Badge tone="light">{LEVELS[p.level]}</Badge>}
          {p.foot && <Badge tone="light">Pie {FEET[p.foot].toLowerCase()}</Badge>}
          {p.is_available && <Badge tone="success">● Disponible para jugar</Badge>}
        </div>
        <div className="mt-5 grid grid-cols-3 gap-2">
          <Stat dark label="Partidos" value={stats.played} />
          <Stat dark label="Goles" value={stats.goals} />
          <Stat dark label="Asistencias" value={stats.assists} />
        </div>
      </div>
    </div>
  );
}

export function AvailabilityList({ p }: { p: Profile }) {
  if (!p.availability.length) return <p className="text-sm text-negro/60">No cargó días y horarios.</p>;
  return (
    <ul className="flex flex-wrap gap-2">
      {[...p.availability].sort((a, b) => a.day - b.day).map((s) => (
        <li key={s.day} className="rounded-lg border border-dorado bg-blanco px-3 py-2 text-sm">
          <span className="font-bold">{dayShort(s.day)}</span> {s.from}–{s.to}
        </li>
      ))}
    </ul>
  );
}

export function WhatsappButton({ number, text, label = "Escribir por WhatsApp" }: { number: string; text: string; label?: string }) {
  return (
    <a href={whatsappLink(number, text)} target="_blank" rel="noopener noreferrer"
      className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-whatsapp px-5 font-bold text-negro hover:brightness-95">
      <IconWhatsapp /> {label}
    </a>
  );
}
