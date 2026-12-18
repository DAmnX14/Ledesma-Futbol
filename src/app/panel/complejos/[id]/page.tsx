import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ownerBooking } from "@/app/actions/bookings";
import { blockSlot, toggleField, unblockSlot } from "@/app/actions/complexes";
import { DayPicker, SlotGrid } from "@/components/slot-grid";
import { Badge, Button, ButtonLink, Card, Notice, PageHeader, Section, SectionTitle, Skeleton } from "@/components/ui";
import { list, one } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { MODALITIES, money, SURFACES } from "@/lib/labels";
import { slotGrid } from "@/lib/queries";
import { addDays, formatDay, formatWhen, localDate, localTime } from "@/lib/time";
import { ComplexForm, FieldForm } from "../../forms";

export default function Page(props: PageProps<"/panel/complejos/[id]">) {
  return <Suspense fallback={<Skeleton rows={6} />}><Content {...props} /></Suspense>;
}

const inputDark = "mt-1 block min-h-12 w-full rounded-lg border border-dorado bg-negro-2 px-3 text-blanco";

async function Content({ params, searchParams }: PageProps<"/panel/complejos/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const user = await requireUser(`/panel/complejos/${id}`);
  const complex = await one("complexes", { id });
  if (!complex || (complex.owner_id !== user.id && !user.is_admin)) notFound();

  const today = localDate();
  const date = typeof sp.fecha === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.fecha) ? sp.fecha : today;
  const fields = await list("fields", { complex_id: complex.id });
  const active = fields.filter((f) => f.is_active);
  const grid = await slotGrid(complex, active, date);
  const blocks = active.length ? (await list("field_blocks", { field_id: active.map((f) => f.id) })).filter((b) => localDate(b.starts_at) === date) : [];

  const base = `/panel/complejos/${complex.id}`;
  const fieldId = typeof sp.cancha === "string" ? sp.cancha : null;
  const turno = typeof sp.turno === "string" ? sp.turno : null;
  const chosenField = fieldId ? active.find((f) => f.id === fieldId) : undefined;
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = addDays(today, i);
    const f = formatDay(d);
    return { date: d, dow: f.dow, day: f.day, label: i === 0 ? "Hoy" : undefined };
  });

  return (
    <>
      <PageHeader title={complex.name} subtitle="Administración del complejo" back="/panel" action={<ButtonLink href={`/canchas/${complex.slug}`} kind="secondary" small>Ver público</ButtonLink>} />
      {sp.nuevo && <div className="mx-auto max-w-5xl px-4 pt-4"><Notice tone="success">¡Complejo registrado! Ahora agregá tus canchas con sus precios.</Notice></div>}

      <Section aria-labelledby="grilla">
        <SectionTitle id="grilla">Grilla del día</SectionTitle>
        {typeof sp.error === "string" && <div className="mb-4"><Notice tone="error">{sp.error}</Notice></div>}
        <DayPicker days={days} selected={date} hrefFor={(d) => `${base}?fecha=${d}#grilla`} />
        {chosenField && turno && (
          <div id="confirmar" className="scroll-mt-20"><Card dark className="mb-4">
            <p className="titulo text-xl text-dorado">{chosenField.name} · {formatWhen(turno)}</p>
            <div className="mt-3 grid gap-4 md:grid-cols-2">
              <form action={ownerBooking} className="space-y-2">
                <input type="hidden" name="field_id" value={chosenField.id} />
                <input type="hidden" name="starts_at" value={turno} />
                <label className="block text-sm font-semibold">Reserva manual a nombre de
                  <input name="contact_name" required placeholder="Ej: Juan (llamó por teléfono)" className={inputDark} />
                </label>
                <Button full small>Reservar turno</Button>
              </form>
              <form action={blockSlot} className="space-y-2">
                <input type="hidden" name="field_id" value={chosenField.id} />
                <input type="hidden" name="starts_at" value={turno} />
                <input type="hidden" name="date" value={date} />
                <div className="grid grid-cols-[2fr_1fr] gap-2">
                  <label className="block text-sm font-semibold">Motivo del bloqueo<input name="reason" placeholder="Ej: Escuelita" className={inputDark} /></label>
                  <label className="block text-sm font-semibold">Horas<input name="hours" type="number" min={1} max={12} defaultValue={1} className={inputDark} /></label>
                </div>
                <Button kind="secondary" full small>Bloquear turno</Button>
              </form>
            </div>
          </Card></div>
        )}
        {active.length ? (
          <SlotGrid grid={grid} selected={fieldId && turno ? { fieldId, startsAt: turno } : undefined}
            hrefFor={(f, s) => `${base}?fecha=${date}&cancha=${f.id}&turno=${encodeURIComponent(s.starts_at)}#confirmar`} />
        ) : <p className="text-sm text-negro/70">Agregá al menos una cancha para ver la grilla.</p>}
        {blocks.length > 0 && (
          <ul className="mt-4 space-y-2">
            {blocks.map((b) => (
              <li key={b.id} className="flex items-center gap-3 rounded-lg bg-crema-2 p-2 text-sm">
                <span className="flex-1"><b>{active.find((f) => f.id === b.field_id)?.name}</b> · {localTime(b.starts_at)}–{localTime(b.ends_at)} {b.reason && `· ${b.reason}`}</span>
                <form action={unblockSlot}><input type="hidden" name="block_id" value={b.id} /><Button kind="outline-dark" small>Desbloquear</Button></form>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section dark>
        <SectionTitle dark>Canchas y precios</SectionTitle>
        <ul className="grid gap-3 md:grid-cols-2">
          {fields.map((f) => (
            <li key={f.id} className={`escudo-borde rounded-xl bg-negro-2 p-4 ${f.is_active ? "" : "opacity-60"}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="titulo text-xl">{f.name}</p>
                  <div className="mt-1 flex flex-wrap gap-1"><Badge tone="gold">{MODALITIES[f.modality]}</Badge><Badge tone="light">{SURFACES[f.surface]}</Badge>{f.is_covered && <Badge tone="light">Techada</Badge>}</div>
                  <p className="mt-2 text-sm text-dorado-claro">{money(f.price_per_hour)} · noche {money(f.price_night ?? f.price_per_hour)} · finde {money(f.price_weekend ?? f.price_night ?? f.price_per_hour)}</p>
                </div>
                <form action={toggleField}><input type="hidden" name="field_id" value={f.id} /><Button kind="secondary" small>{f.is_active ? "Pausar" : "Activar"}</Button></form>
              </div>
              <details className="mt-2 rounded-lg bg-crema p-3 text-negro">
                <summary className="cursor-pointer font-semibold">Editar</summary>
                <div className="mt-3"><FieldForm complexId={complex.id} field={f} /></div>
              </details>
            </li>
          ))}
          <li className="rounded-xl bg-crema p-4 text-negro">
            <p className="titulo mb-2 text-xl">+ Agregar cancha</p>
            <FieldForm complexId={complex.id} />
          </li>
        </ul>
      </Section>

      <Section>
        <details className="rounded-xl border border-dorado bg-blanco/70">
          <summary className="min-h-14 cursor-pointer px-4 py-4 font-semibold">Datos del complejo, horarios y WhatsApp</summary>
          <div className="border-t border-dorado/30 p-4"><ComplexForm complex={complex} userId={user.id} /></div>
        </details>
      </Section>
    </>
  );
}
