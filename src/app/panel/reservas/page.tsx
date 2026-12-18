import type { Metadata } from "next";
import { Suspense } from "react";
import { Notice, PageHeader, Section, SectionTitle, Skeleton } from "@/components/ui";
import { list } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { BookingRow } from "../booking-row";

export const metadata: Metadata = { title: "Reservas del complejo" };

export default function Page({ searchParams }: PageProps<"/panel/reservas">) {
  return (
    <>
      <PageHeader title="Reservas" subtitle="Aceptá, rechazá y marcá como pagadas." back="/panel" />
      <Suspense fallback={<Skeleton rows={6} />}><Content searchParams={searchParams} /></Suspense>
    </>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/panel/reservas">["searchParams"] }) {
  const user = await requireUser("/panel/reservas");
  const sp = await searchParams;
  const complexes = await list("complexes", { owner_id: user.id });
  const fields = complexes.length ? await list("fields", { complex_id: complexes.map((c) => c.id) }) : [];
  const bookings = fields.length ? await list("bookings", { field_id: fields.map((f) => f.id) }) : [];
  const profiles = new Map((await list("profiles")).map((p) => [p.id, p]));
  const F = new Map(fields.map((f) => [f.id, f]));
  const now = new Date().toISOString();
  const upcoming = bookings.filter((b) => b.ends_at >= now && (b.status === "pendiente" || b.status === "confirmada")).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const history = bookings.filter((b) => !upcoming.includes(b)).sort((a, b) => b.starts_at.localeCompare(a.starts_at)).slice(0, 50);
  return (
    <Section>
      {typeof sp.error === "string" && <div className="mb-4"><Notice tone="error">{sp.error}</Notice></div>}
      <SectionTitle>Próximas</SectionTitle>
      {upcoming.length ? <ul className="mb-8 space-y-2">{upcoming.map((b) => <BookingRow key={b.id} b={b} field={F.get(b.field_id)} user={profiles.get(b.user_id)} />)}</ul>
        : <p className="mb-8 text-sm text-negro/70">No hay reservas próximas.</p>}
      <SectionTitle>Historial</SectionTitle>
      {history.length ? <ul className="space-y-2">{history.map((b) => <BookingRow key={b.id} b={b} field={F.get(b.field_id)} user={profiles.get(b.user_id)} actions={false} />)}</ul>
        : <p className="text-sm text-negro/70">Todavía no hay historial.</p>}
    </Section>
  );
}
