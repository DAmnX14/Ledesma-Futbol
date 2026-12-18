import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Avatar, Badge, ButtonLink, EmptyState, PageHeader, Skeleton } from "@/components/ui";
import { list } from "@/lib/db";
import { LEVELS, POSITIONS, ZONES } from "@/lib/labels";
import { dayShort } from "@/lib/time";
import type { Level, Position } from "@/lib/types";

export const metadata: Metadata = { title: "Jugadores" };

export default function Page({ searchParams }: PageProps<"/jugadores">) {
  return (
    <>
      <PageHeader title="Jugadores" subtitle="Encontrá jugadores disponibles para completar tu equipo." />
      <Suspense fallback={<Skeleton rows={6} />}><Content searchParams={searchParams} /></Suspense>
    </>
  );
}

const sel = "min-h-11 rounded-lg border border-negro/25 bg-blanco px-2 text-sm";

async function Content({ searchParams }: { searchParams: PageProps<"/jugadores">["searchParams"] }) {
  const sp = await searchParams;
  const pick = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const position = pick("posicion"), zone = pick("zona"), level = pick("nivel"), day = pick("dia");
  const onlyAvailable = pick("disponibles") !== "0";
  const players = (await list("profiles")).filter((p) => p.position
    && (!onlyAvailable || p.is_available)
    && (!position || p.position === position)
    && (!zone || p.zone === zone)
    && (!level || p.level === level)
    && (!day || p.availability.some((a) => a.day === Number(day))));

  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <form className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-5" aria-label="Filtros">
        <select name="posicion" defaultValue={position} className={sel} aria-label="Posición"><option value="">Posición</option>{Object.entries(POSITIONS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <select name="zona" defaultValue={zone} className={sel} aria-label="Zona"><option value="">Zona</option>{ZONES.map((z) => <option key={z}>{z}</option>)}</select>
        <select name="nivel" defaultValue={level} className={sel} aria-label="Nivel"><option value="">Nivel</option>{Object.entries(LEVELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <select name="dia" defaultValue={day} className={sel} aria-label="Día"><option value="">Cualquier día</option>{[1, 2, 3, 4, 5, 6, 0].map((d) => <option key={d} value={d}>{dayShort(d)}</option>)}</select>
        <select name="disponibles" defaultValue={onlyAvailable ? "1" : "0"} className={sel} aria-label="Disponibilidad"><option value="1">Solo disponibles</option><option value="0">Todos</option></select>
        <button className="col-span-2 min-h-11 rounded-lg bg-negro font-semibold text-dorado sm:col-span-5">Filtrar</button>
      </form>
      {players.length === 0 ? (
        <EmptyState title="No encontramos jugadores con esos filtros" action={<ButtonLink href="/jugadores?disponibles=0" kind="outline-dark">Ver todos</ButtonLink>} />
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2">
          {players.map((p) => (
            <li key={p.id}>
              <Link href={`/jugadores/${p.id}`} className="escudo-borde-claro flex items-center gap-3 rounded-xl bg-blanco/70 p-3 hover:bg-blanco">
                <Avatar name={p.full_name} src={p.avatar_url} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{p.nickname ? `${p.nickname} · ` : ""}<span className="font-normal">{p.full_name}</span></p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <Badge tone="dark">{POSITIONS[p.position as Position]}</Badge>
                    {p.level && <Badge>{LEVELS[p.level as Level]}</Badge>}
                    {p.is_available && <Badge tone="success">Disponible</Badge>}
                  </div>
                  <p className="mt-1 text-xs text-negro/60">{p.zone}{p.availability.length ? ` · ${p.availability.map((a) => dayShort(a.day)).join(", ")}` : ""}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
