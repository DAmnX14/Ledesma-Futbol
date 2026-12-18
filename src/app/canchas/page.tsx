import type { Metadata } from "next";
import { Suspense } from "react";
import { ComplexCard } from "@/components/cards";
import { Map } from "@/components/map";
import { EmptyState, PageHeader, Skeleton } from "@/components/ui";
import { MODALITIES, SERVICES } from "@/lib/labels";
import { complexCards } from "@/lib/queries";

export const metadata: Metadata = { title: "Canchas" };

export default function Page({ searchParams }: PageProps<"/canchas">) {
  return (
    <>
      <PageHeader title="Canchas" subtitle="Complejos de Ledesma: mirá los turnos libres y reservá." />
      <Suspense fallback={<Skeleton rows={4} />}><Content searchParams={searchParams} /></Suspense>
    </>
  );
}

const sel = "min-h-11 rounded-lg border border-negro/25 bg-blanco px-2 text-sm";

async function Content({ searchParams }: { searchParams: PageProps<"/canchas">["searchParams"] }) {
  const sp = await searchParams;
  const tipo = typeof sp.tipo === "string" ? sp.tipo : "";
  const servicio = typeof sp.servicio === "string" ? sp.servicio : "";
  const techada = sp.techada === "1";
  const cards = (await complexCards()).filter((c) =>
    (!tipo || c.fields.some((f) => f.modality === tipo))
    && (!servicio || c.complex.services.includes(servicio))
    && (!techada || c.fields.some((f) => f.is_covered)));
  const points = cards.filter((c) => c.complex.lat != null).map((c) => ({
    lat: c.complex.lat!, lng: c.complex.lng!, title: c.complex.name, subtitle: c.complex.address, href: `/canchas/${c.complex.slug}`,
  }));
  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <form className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Filtros">
        <select name="tipo" defaultValue={tipo} className={sel} aria-label="Tipo de cancha"><option value="">Todas las canchas</option>{Object.entries(MODALITIES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <select name="servicio" defaultValue={servicio} className={sel} aria-label="Servicio"><option value="">Cualquier servicio</option>{Object.entries(SERVICES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <label className="flex min-h-11 items-center gap-2 rounded-lg border border-negro/25 bg-blanco px-3 text-sm"><input type="checkbox" name="techada" value="1" defaultChecked={techada} className="h-5 w-5 accent-[#D4A63A]" /> Techada</label>
        <button className="min-h-11 rounded-lg bg-negro font-semibold text-dorado">Filtrar</button>
      </form>
      {points.length > 0 && <Map points={points} className="mb-6 h-64 md:h-80" />}
      {cards.length ? <div className="grid gap-4 md:grid-cols-3">{cards.map((c) => <ComplexCard key={c.complex.id} {...c} />)}</div>
        : <EmptyState title="Ningún complejo coincide con esos filtros" />}
    </div>
  );
}
