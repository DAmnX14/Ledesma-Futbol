import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { cancelBooking } from "@/app/actions/bookings";
import { Badge, Button, ButtonLink, EmptyState, Notice, PageHeader, Section, Skeleton } from "@/components/ui";
import { list } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { BOOKING_STATUS, money } from "@/lib/labels";
import { formatWhen } from "@/lib/time";

export const metadata: Metadata = { title: "Mis reservas" };

export default function Page({ searchParams }: PageProps<"/perfil/reservas">) {
  return (
    <>
      <PageHeader title="Mis reservas" back="/perfil" />
      <Suspense fallback={<Skeleton rows={4} />}><Content searchParams={searchParams} /></Suspense>
    </>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/perfil/reservas">["searchParams"] }) {
  const user = await requireUser("/perfil/reservas");
  const sp = await searchParams;
  const [bookings, fields, complexes] = await Promise.all([list("bookings", { user_id: user.id }), list("fields"), list("complexes")]);
  const F = new Map(fields.map((f) => [f.id, f])), C = new Map(complexes.map((c) => [c.id, c]));
  const sorted = bookings.sort((a, b) => b.starts_at.localeCompare(a.starts_at));
  const now = new Date().toISOString();
  return (
    <Section>
      {sp.nueva && <div className="mb-4"><Notice tone="success">¡Reserva solicitada! El complejo la tiene que confirmar; te avisamos en notificaciones.</Notice></div>}
      {sp.pago === "ok" && <div className="mb-4"><Notice tone="success">Pago de la seña recibido.</Notice></div>}
      {!sorted.length ? <EmptyState title="No tenés reservas" action={<ButtonLink href="/canchas">Reservar cancha</ButtonLink>} /> : (
        <ul className="space-y-2">
          {sorted.map((b) => {
            const f = F.get(b.field_id), c = f ? C.get(f.complex_id) : undefined;
            const tone = b.status === "confirmada" ? "success" : b.status === "pendiente" ? "gold" : "error";
            return (
              <li key={b.id} className="escudo-borde-claro rounded-xl bg-blanco/70 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold">{formatWhen(b.starts_at)}</p>
                    {c && <Link href={`/canchas/${c.slug}`} className="text-sm underline decoration-dorado">{c.name}</Link>}
                    <p className="text-sm text-negro/70">{f?.name}</p>
                  </div>
                  <div className="text-right"><Badge tone={tone}>{BOOKING_STATUS[b.status]}</Badge><p className="titulo mt-1 text-lg">{money(b.price)}</p></div>
                </div>
                {b.starts_at > now && (b.status === "pendiente" || b.status === "confirmada") && (
                  <form action={cancelBooking} className="mt-2"><input type="hidden" name="id" value={b.id} /><Button kind="outline-dark" small>Cancelar reserva</Button></form>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Section>
  );
}
