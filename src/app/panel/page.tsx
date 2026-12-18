import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Badge, ButtonLink, Card, PageHeader, Section, SectionTitle, Skeleton, Stat } from "@/components/ui";
import { IconChevron } from "@/components/icons";
import { list } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { money } from "@/lib/labels";
import { localDate } from "@/lib/time";
import { BookingRow } from "./booking-row";
import { ComplexForm } from "./forms";

export const metadata: Metadata = { title: "Panel del complejo" };

export default function Page() {
  return (
    <>
      <PageHeader title="Mi complejo" subtitle="Turnos, reservas y precios de tus canchas." />
      <Suspense fallback={<Skeleton rows={5} />}><Content /></Suspense>
    </>
  );
}

async function Content() {
  const user = await requireUser("/panel");
  const complexes = await list("complexes", { owner_id: user.id });
  if (!complexes.length) {
    return (
      <Section>
        <Card className="mx-auto max-w-lg">
          <SectionTitle>Registrá tu complejo</SectionTitle>
          <p className="mb-4 text-sm text-negro/70">Cargá los datos y después agregás las canchas con sus precios. Es gratis.</p>
          <ComplexForm userId={user.id} />
        </Card>
      </Section>
    );
  }
  const fields = await list("fields", { complex_id: complexes.map((c) => c.id) });
  const bookings = fields.length ? await list("bookings", { field_id: fields.map((f) => f.id) }) : [];
  const profiles = new Map((await list("profiles")).map((p) => [p.id, p]));
  const F = new Map(fields.map((f) => [f.id, f]));
  const today = localDate();
  const todays = bookings.filter((b) => localDate(b.starts_at) === today && b.status === "confirmada").sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const pending = bookings.filter((b) => b.status === "pendiente" && b.starts_at > new Date().toISOString()).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const income = todays.reduce((s, b) => s + b.price, 0);

  return (
    <>
      <Section dark className="py-6">
        <div className="grid grid-cols-3 gap-2">
          <Stat dark label="Turnos hoy" value={todays.length} />
          <Stat dark label="Pendientes" value={pending.length} />
          <Stat dark label="Hoy" value={<span className="text-2xl">{money(income)}</span>} />
        </div>
      </Section>
      <Section>
        <SectionTitle action={<ButtonLink href="/panel/reservas" kind="outline-dark" small>Todas</ButtonLink>}>Para confirmar</SectionTitle>
        {pending.length ? <ul className="mb-8 space-y-2">{pending.map((b) => <BookingRow key={b.id} b={b} field={F.get(b.field_id)} user={profiles.get(b.user_id)} />)}</ul>
          : <p className="mb-8 text-sm text-negro/70">No hay reservas esperando respuesta.</p>}

        <SectionTitle>Hoy</SectionTitle>
        {todays.length ? <ul className="mb-8 space-y-2">{todays.map((b) => <BookingRow key={b.id} b={b} field={F.get(b.field_id)} user={profiles.get(b.user_id)} />)}</ul>
          : <p className="mb-8 text-sm text-negro/70">No hay turnos confirmados para hoy.</p>}

        <SectionTitle>Mis complejos</SectionTitle>
        <ul className="space-y-2">
          {complexes.map((c) => (
            <li key={c.id}>
              <Link href={`/panel/complejos/${c.id}`} className="escudo-borde flex min-h-16 items-center gap-3 rounded-xl bg-negro px-4 text-blanco">
                <span className="flex-1"><span className="titulo block text-xl">{c.name}</span><span className="text-xs text-dorado-claro">{fields.filter((f) => f.complex_id === c.id).length} canchas · grilla, precios y bloqueos</span></span>
                {c.is_featured && <Badge tone="gold">Destacado</Badge>}
                <IconChevron className="text-dorado" />
              </Link>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
