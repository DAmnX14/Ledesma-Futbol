import { notFound } from "next/navigation";
import { Suspense } from "react";
import { createBooking } from "@/app/actions/bookings";
import { FieldDrawing } from "@/components/cards";
import { IconCheck, IconPin } from "@/components/icons";
import { Map } from "@/components/map";
import { WhatsappButton } from "@/components/player";
import { DayPicker, SlotGrid } from "@/components/slot-grid";
import { Badge, Button, ButtonLink, Card, Notice, Section, SectionTitle, Skeleton, Stars } from "@/components/ui";
import { currentUser, list, one } from "@/lib/db";
import { MODALITIES, SERVICES, SURFACES, money } from "@/lib/labels";
import { linkableMatches, matchViews, slotGrid } from "@/lib/queries";
import { addDays, formatDay, formatWhen, localDate } from "@/lib/time";

export default function Page(props: PageProps<"/canchas/[slug]">) {
  return <Suspense fallback={<Skeleton rows={6} />}><Content {...props} /></Suspense>;
}

async function Content({ params, searchParams }: PageProps<"/canchas/[slug]">) {
  const { slug } = await params;
  const sp = await searchParams;
  const complex = await one("complexes", { slug });
  if (!complex) notFound();
  const today = localDate();
  const date = typeof sp.fecha === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.fecha) && sp.fecha >= today ? sp.fecha : today;
  const [fields, me] = await Promise.all([list("fields", { complex_id: complex.id, is_active: true }), currentUser()]);
  const grid = await slotGrid(complex, fields, date);

  // Turno elegido (desde la grilla)
  const fieldId = typeof sp.cancha === "string" ? sp.cancha : null;
  const startsAt = typeof sp.turno === "string" ? sp.turno : null;
  const chosen = fieldId && startsAt ? grid.find((g) => g.field.id === fieldId)?.slots.find((s) => s.starts_at === startsAt && s.state === "libre") : undefined;
  const chosenField = chosen ? fields.find((f) => f.id === fieldId) : undefined;
  const matches = chosen && me ? await matchViews(await linkableMatches(me.id)) : [];

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(today, i);
    const f = formatDay(d);
    return { date: d, dow: f.dow, day: f.day, label: i === 0 ? "Hoy" : i === 1 ? "Mañ" : undefined };
  });
  const base = `/canchas/${complex.slug}`;
  const wa = `Hola! Te escribo desde Ledesma Fútbol. Quería consultar disponibilidad de la cancha de ${fields[0] ? MODALITIES[fields[0].modality].toLowerCase() : "fútbol"} para el día ___ a las ___ hs.`;

  return (
    <>
      <div className="relative bg-negro text-blanco">
        <div className="flex h-44 items-center justify-center bg-negro-2" style={complex.photos[0] ? { backgroundImage: `url(${complex.photos[0]})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}>
          {!complex.photos[0] && <FieldDrawing className="h-32 w-56" />}
        </div>
        <div className="mx-auto max-w-5xl px-4 pb-6 pt-4">
          <Stars size={10} className="mb-1 flex" />
          <h1 className="titulo text-3xl">{complex.name}</h1>
          <p className="mt-1 flex items-center gap-1 text-sm text-dorado-claro"><IconPin size={16} />{complex.address}</p>
          {complex.description && <p className="mt-2 text-sm text-dorado-claro/90">{complex.description}</p>}
          <ul className="mt-3 flex flex-wrap gap-2">
            {complex.services.map((s) => <li key={s}><Badge tone="light"><IconCheck size={12} /> {SERVICES[s] ?? s}</Badge></li>)}
          </ul>
          <div className="mt-5"><WhatsappButton number={complex.whatsapp} text={wa} label="Consultar por WhatsApp" /></div>
          {me?.id === complex.owner_id && <ButtonLink href={`/panel/complejos/${complex.id}`} kind="secondary" full className="mt-2">Administrar mi complejo</ButtonLink>}
        </div>
      </div>

      <Section aria-labelledby="turnos">
        <SectionTitle id="turnos">Turnos</SectionTitle>
        {typeof sp.error === "string" && <div className="mb-4"><Notice tone="error">{sp.error}</Notice></div>}
        <DayPicker days={days} selected={date} hrefFor={(d) => `${base}?fecha=${d}#turnos`} />

        {chosen && chosenField && (
          <div id="confirmar" className="scroll-mt-20"><Card dark className="mb-5">
            <p className="titulo text-xl text-dorado">Confirmar reserva</p>
            <p className="mt-1">{chosenField.name} · {formatWhen(chosen.starts_at)}</p>
            <p className="titulo mt-1 text-3xl">{money(chosen.price)}</p>
            {complex.deposit_amount > 0 && <p className="text-sm text-dorado-claro">El complejo pide una seña de {money(complex.deposit_amount)}. Por ahora la coordinás con el dueño; pronto se va a poder pagar con Mercado Pago.</p>}
            {me ? (
              <form action={createBooking} className="mt-4 space-y-3">
                <input type="hidden" name="field_id" value={chosenField.id} />
                <input type="hidden" name="starts_at" value={chosen.starts_at} />
                <input type="hidden" name="date" value={date} />
                {matches.length > 0 && (
                  <label className="block text-sm font-semibold">Vincular a un partido (opcional)
                    <select name="match_id" className="mt-1 block min-h-12 w-full rounded-lg border border-dorado bg-negro-2 px-3 text-blanco">
                      <option value="">Sin vincular</option>
                      {matches.map((v) => <option key={v.match.id} value={v.match.id}>{v.home.name} vs {v.away?.name ?? "a definir"} · {formatWhen(v.match.starts_at)}</option>)}
                    </select>
                  </label>
                )}
                <label className="block text-sm font-semibold">Comentario para el complejo (opcional)
                  <input name="notes" className="mt-1 block min-h-12 w-full rounded-lg border border-dorado bg-negro-2 px-3 text-blanco" placeholder="Ej: necesitamos pecheras" />
                </label>
                <Button full>Solicitar reserva</Button>
                <p className="text-center text-xs text-dorado-claro">El complejo confirma la reserva y te avisamos.</p>
              </form>
            ) : (
              <ButtonLink href={`/ingresar?next=${encodeURIComponent(`${base}?fecha=${date}&cancha=${chosenField.id}&turno=${chosen.starts_at}`)}`} full className="mt-4">Ingresá para reservar</ButtonLink>
            )}
          </Card></div>
        )}

        <SlotGrid grid={grid} selected={chosen && fieldId ? { fieldId, startsAt: chosen.starts_at } : undefined}
          hrefFor={(f, s) => `${base}?fecha=${date}&cancha=${f.id}&turno=${encodeURIComponent(s.starts_at)}#confirmar`} />
      </Section>

      <Section dark>
        <SectionTitle dark>Canchas y precios</SectionTitle>
        <ul className="grid gap-3 md:grid-cols-2">
          {fields.map((f) => (
            <li key={f.id} className="escudo-borde rounded-xl bg-negro-2 p-4">
              <p className="titulo text-xl">{f.name}</p>
              <div className="mt-1 flex flex-wrap gap-1.5"><Badge tone="gold">{MODALITIES[f.modality]}</Badge><Badge tone="light">{SURFACES[f.surface]}</Badge><Badge tone="light">{f.is_covered ? "Techada" : "Al aire libre"}</Badge></div>
              <dl className="mt-3 grid grid-cols-3 gap-2 text-center text-xs text-dorado-claro">
                <div><dt>Día</dt><dd className="titulo text-lg text-blanco">{money(f.price_per_hour)}</dd></div>
                <div><dt>Noche ({f.night_from.slice(0, 5)})</dt><dd className="titulo text-lg text-blanco">{money(f.price_night ?? f.price_per_hour)}</dd></div>
                <div><dt>Fin de semana</dt><dd className="titulo text-lg text-blanco">{money(f.price_weekend ?? f.price_night ?? f.price_per_hour)}</dd></div>
              </dl>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-dorado-claro">Horario: {complex.opens_at.slice(0, 5)} a {complex.closes_at.slice(0, 5)} hs</p>
        {complex.lat != null && complex.lng != null && <Map points={[{ lat: complex.lat, lng: complex.lng, title: complex.name, subtitle: complex.address }]} className="mt-4 h-56" />}
      </Section>
    </>
  );
}
