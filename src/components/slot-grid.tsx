import Link from "next/link";
import type { Slot } from "@/lib/queries";
import type { Field } from "@/lib/types";
import { money, MODALITIES } from "@/lib/labels";

/** Grilla de turnos: filas = horas, columnas = canchas. Verde libre, rojo reservado, gris bloqueado. */
export function SlotGrid({ grid, hrefFor, selected }: { grid: { field: Field; slots: Slot[] }[]; hrefFor: (field: Field, slot: Slot) => string | null; selected?: { fieldId: string; startsAt: string } }) {
  if (!grid.length) return null;
  const hours = grid[0].slots.map((s) => s.hour);
  return (
    <div>
      <ul className="mb-3 flex flex-wrap gap-3 text-xs font-semibold" aria-label="Referencias">
        <li className="flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded bg-exito" />Libre</li>
        <li className="flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded bg-error" />Reservado</li>
        <li className="flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded bg-negro-3" />Bloqueado</li>
      </ul>
      <div className="scroll-x overflow-x-auto">
        <table className="w-full min-w-[320px] border-separate border-spacing-1">
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 w-14 bg-crema text-left text-xs">Hora</th>
              {grid.map(({ field }) => (
                <th key={field.id} scope="col" className="rounded-lg bg-negro px-2 py-2 text-left text-xs text-blanco">
                  <span className="block font-bold text-dorado">{field.name.split("·")[0].trim()}</span>
                  <span className="font-normal text-dorado-claro">{MODALITIES[field.modality]}{field.is_covered ? " · techada" : ""}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {hours.map((hour, i) => (
              <tr key={hour}>
                <th scope="row" className="sticky left-0 bg-crema text-left text-sm font-bold">{hour}</th>
                {grid.map(({ field, slots }) => {
                  const s = slots[i];
                  const href = s.state === "libre" ? hrefFor(field, s) : null;
                  const isSel = selected?.fieldId === field.id && selected.startsAt === s.starts_at;
                  const base = "turno flex w-full flex-col justify-center rounded-lg px-2 text-left text-xs font-semibold";
                  if (href) {
                    return (
                      <td key={field.id}>
                        <Link href={href} scroll={false} aria-label={`Reservar ${field.name} a las ${hour}, ${money(s.price)}`}
                          className={`${base} ${isSel ? "bg-dorado text-negro ring-2 ring-negro" : "bg-exito text-blanco hover:brightness-110"}`}>
                          <span>{isSel ? "Elegido" : "Libre"}</span><span className="font-normal opacity-90">{money(s.price)}</span>
                        </Link>
                      </td>
                    );
                  }
                  const label = s.state === "reservado" ? "Reservado" : s.state === "bloqueado" ? "Bloqueado" : "—";
                  const cls = s.state === "reservado" ? "bg-error text-blanco" : s.state === "bloqueado" ? "bg-negro-3 text-dorado-claro" : "bg-crema-2 text-negro/40";
                  return <td key={field.id}><span className={`${base} ${cls}`}>{label}</span></td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function DayPicker({ days, selected, hrefFor }: { days: { date: string; dow: string; day: string; label?: string }[]; selected: string; hrefFor: (date: string) => string }) {
  return (
    <nav aria-label="Elegir día" className="scroll-x -mx-4 mb-4 flex gap-2 overflow-x-auto px-4">
      {days.map((d) => (
        <Link key={d.date} href={hrefFor(d.date)} scroll={false} aria-current={d.date === selected ? "date" : undefined}
          className={`flex min-h-16 min-w-16 flex-col items-center justify-center rounded-lg border px-2 ${d.date === selected ? "border-dorado bg-negro text-dorado" : "border-negro/20 bg-blanco"}`}>
          <span className="text-xs font-bold uppercase">{d.label ?? d.dow}</span>
          <span className="titulo text-2xl">{d.day}</span>
        </Link>
      ))}
    </nav>
  );
}
