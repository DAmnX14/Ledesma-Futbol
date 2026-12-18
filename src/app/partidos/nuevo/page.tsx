import type { Metadata } from "next";
import { Suspense } from "react";
import { createChallenge } from "@/app/actions/matches";
import { Chips, Input, Select, Textarea } from "@/components/form";
import { Button, ButtonLink, Card, EmptyState, Notice, PageHeader, Skeleton } from "@/components/ui";
import { list } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { MODALITIES } from "@/lib/labels";
import { managedTeams } from "@/lib/queries";
import { addDays, localDate } from "@/lib/time";

export const metadata: Metadata = { title: "Desafiar" };

const ERRORS: Record<string, string> = { equipo: "Elegí uno de tus equipos.", fecha: "Elegí día y horario.", pasado: "Ese horario ya pasó." };

export default function Page({ searchParams }: PageProps<"/partidos/nuevo">) {
  return (
    <>
      <PageHeader title="Desafiar" subtitle="Proponé un amistoso a un equipo o publicá un desafío abierto." back="/partidos" />
      <Suspense fallback={<Skeleton />}><Content searchParams={searchParams} /></Suspense>
    </>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/partidos/nuevo">["searchParams"] }) {
  const user = await requireUser("/partidos/nuevo");
  const sp = await searchParams;
  const mine = await managedTeams(user.id);
  if (!mine.length) {
    return <div className="mx-auto max-w-md px-4 py-6"><EmptyState title="Necesitás ser capitán o delegado" action={<ButtonLink href="/equipos/nuevo">Crear mi equipo</ButtonLink>}>Los desafíos los manda el capitán de un equipo.</EmptyState></div>;
  }
  const [teams, fields, complexes] = await Promise.all([list("teams"), list("fields", { is_active: true }), list("complexes")]);
  const rival = teams.find((t) => t.slug === sp.rival);
  const home = mine.find((t) => t.slug === sp.equipo) ?? mine[0];
  const C = new Map(complexes.map((c) => [c.id, c]));
  const fieldOptions = Object.fromEntries(fields.map((f) => [f.id, `${C.get(f.complex_id)?.name} · ${f.name}`]));
  const error = typeof sp.error === "string" ? ERRORS[sp.error] ?? sp.error : null;

  return (
    <div className="mx-auto max-w-md px-4 py-6">
      <Card>
        <form action={createChallenge} className="space-y-4">
          {error && <Notice tone="error">{error}</Notice>}
          <Select label="Mi equipo" name="home_team_id" defaultValue={home.id} options={Object.fromEntries(mine.map((t) => [t.id, t.name]))} />
          <Select label="Rival" name="away_team_id" defaultValue={rival?.id ?? ""} placeholder="Desafío abierto (que lo tome cualquiera)"
            options={Object.fromEntries(teams.filter((t) => !mine.some((m) => m.id === t.id)).map((t) => [t.id, `${t.name} · ${t.neighborhood ?? ""}`]))} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Día" name="date" type="date" required min={localDate()} defaultValue={addDays(localDate(), 2)} />
            <Input label="Hora" name="time" type="time" required defaultValue="21:00" step={1800} />
          </div>
          <Chips label="Modalidad" name="modality" options={MODALITIES} defaultValue={home.modality} />
          <Select label="Cancha propuesta" name="field_id" options={fieldOptions} placeholder="A definir / otra cancha" hint="Cuando se confirme, la reservás desde la grilla del complejo y la vinculás al partido." />
          <Input label="Otra cancha o lugar (si no está en la lista)" name="venue_text" placeholder="Ej: Cancha del Club Talleres" />
          <Textarea label="Mensaje (opcional)" name="message" placeholder="Ej: Pagamos la cancha a medias. ¿Les va?" />
          <Button full>Enviar desafío</Button>
        </form>
      </Card>
    </div>
  );
}
