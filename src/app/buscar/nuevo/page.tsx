import type { Metadata } from "next";
import { Suspense } from "react";
import { createRequest } from "@/app/actions/requests";
import { Chips, Input, Select, Textarea } from "@/components/form";
import { Button, ButtonLink, Card, EmptyState, Notice, PageHeader, Skeleton } from "@/components/ui";
import { list } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { LEVELS, MODALITIES, POSITIONS, ZONES } from "@/lib/labels";
import { managedTeams } from "@/lib/queries";
import { addDays, localDate } from "@/lib/time";

export const metadata: Metadata = { title: "Publicar Me falta uno" };

export default function Page({ searchParams }: PageProps<"/buscar/nuevo">) {
  return (
    <>
      <PageHeader title="Me falta uno" subtitle="Publicá qué jugador necesitás y los disponibles se postulan." back="/buscar" />
      <Suspense fallback={<Skeleton />}><Content searchParams={searchParams} /></Suspense>
    </>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/buscar/nuevo">["searchParams"] }) {
  const user = await requireUser("/buscar/nuevo");
  const sp = await searchParams;
  const mine = await managedTeams(user.id);
  if (!mine.length) return <div className="mx-auto max-w-md px-4 py-6"><EmptyState title="Necesitás ser capitán o delegado" action={<ButtonLink href="/equipos/nuevo">Crear equipo</ButtonLink>} /></div>;
  const [fields, complexes] = await Promise.all([list("fields", { is_active: true }), list("complexes")]);
  const C = new Map(complexes.map((c) => [c.id, c]));
  const team = mine.find((t) => t.slug === sp.equipo) ?? mine[0];
  return (
    <div className="mx-auto max-w-md px-4 py-6">
      <Card>
        <form action={createRequest} className="space-y-4">
          {typeof sp.error === "string" && <Notice tone="error">{sp.error === "fecha" ? "Elegí día y horario." : sp.error === "equipo" ? "Elegí uno de tus equipos." : sp.error}</Notice>}
          <Select label="Equipo" name="team_id" defaultValue={team.id} options={Object.fromEntries(mine.map((t) => [t.id, t.name]))} />
          <Chips label="¿Qué puesto?" name="position" options={{ "": "Cualquiera", ...POSITIONS }} defaultValue="" />
          <Input label="¿Cuántos faltan?" name="needed" type="number" min={1} max={10} defaultValue={1} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Día" name="date" type="date" required min={localDate()} defaultValue={addDays(localDate(), 1)} />
            <Input label="Hora" name="time" type="time" required defaultValue="21:00" />
          </div>
          <Select label="Cancha" name="field_id" placeholder="Otra / a definir" options={Object.fromEntries(fields.map((f) => [f.id, `${C.get(f.complex_id)?.name} · ${f.name}`]))} />
          <Input label="Otro lugar" name="venue_text" placeholder="Si no está en la lista" />
          <Select label="Zona" name="zone" options={ZONES} defaultValue={team.neighborhood ?? ""} placeholder="Elegí la zona" />
          <Chips label="Nivel" name="level" options={{ "": "Cualquiera", ...LEVELS }} defaultValue="" />
          <Chips label="Modalidad" name="modality" options={MODALITIES} defaultValue={team.modality} />
          <Textarea label="Detalles" name="notes" placeholder="Ej: Se paga la cancha entre todos, traer camiseta oscura." />
          <Button full>Publicar aviso</Button>
        </form>
      </Card>
    </div>
  );
}
