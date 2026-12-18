import type { Metadata } from "next";
import { Suspense } from "react";
import { createTournament } from "@/app/actions/tournaments";
import { Chips, Input, Select, Textarea } from "@/components/form";
import { Button, Card, EmptyState, Notice, PageHeader, Skeleton } from "@/components/ui";
import { list } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { CATEGORIES, FORMATS, MODALITIES } from "@/lib/labels";
import { addDays, localDate } from "@/lib/time";

export const metadata: Metadata = { title: "Crear torneo" };

export default function Page({ searchParams }: PageProps<"/torneos/nuevo">) {
  return (
    <>
      <PageHeader title="Crear torneo" back="/torneos" />
      <Suspense fallback={<Skeleton />}><Content searchParams={searchParams} /></Suspense>
    </>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/torneos/nuevo">["searchParams"] }) {
  const user = await requireUser("/torneos/nuevo");
  const sp = await searchParams;
  const complexes = user.is_admin ? await list("complexes") : await list("complexes", { owner_id: user.id });
  if (!user.is_admin && !complexes.length) return <div className="mx-auto max-w-md px-4 py-6"><EmptyState title="Solo para administradores y dueños de complejos" /></div>;
  return (
    <div className="mx-auto max-w-md px-4 py-6">
      <Card>
        <form action={createTournament} className="space-y-4">
          {typeof sp.error === "string" && <Notice tone="error">{sp.error === "datos" ? "Completá nombre y fecha de inicio." : sp.error}</Notice>}
          <Input label="Nombre" name="name" required placeholder="Ej: Copa de Invierno" />
          <Select label="Sede" name="complex_id" options={Object.fromEntries(complexes.map((c) => [c.id, c.name]))} placeholder="Sin sede fija" defaultValue={complexes[0]?.id} />
          <Chips label="Modalidad" name="modality" options={MODALITIES} defaultValue="f5" />
          <Chips label="Categoría" name="category" options={CATEGORIES} defaultValue="libre" />
          <Chips label="Formato" name="format" options={FORMATS} defaultValue="liga" />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Cupo de equipos" name="max_teams" type="number" min={2} max={64} defaultValue={8} />
            <Input label="Inscripción ($)" name="entry_fee" type="number" min={0} step={1000} defaultValue={0} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Empieza" name="starts_on" type="date" required defaultValue={addDays(localDate(), 14)} />
            <Input label="Termina (aprox.)" name="ends_on" type="date" />
          </div>
          <Textarea label="Reglamento" name="rules" rows={6} placeholder="Duración de los partidos, puntos, tarjetas, tolerancia…" />
          <Button full>Crear torneo</Button>
        </form>
      </Card>
    </div>
  );
}
