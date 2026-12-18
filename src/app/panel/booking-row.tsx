import Link from "next/link";
import { manageBooking } from "@/app/actions/bookings";
import { Badge, Button } from "@/components/ui";
import { BOOKING_STATUS, money } from "@/lib/labels";
import { formatWhen } from "@/lib/time";
import type { Booking, Field, Profile } from "@/lib/types";

export function BookingRow({ b, field, user, actions = true }: { b: Booking; field?: Field; user?: Profile; actions?: boolean }) {
  const tone = b.status === "confirmada" ? "success" : b.status === "pendiente" ? "gold" : "error";
  return (
    <li className="escudo-borde-claro rounded-xl bg-blanco/70 p-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-bold">{formatWhen(b.starts_at)}</p>
          <p className="text-sm">{field?.name}</p>
          <p className="text-sm text-negro/70">
            {user ? <Link href={`/jugadores/${user.id}`} className="underline decoration-dorado">{b.contact_name ?? user.full_name}</Link> : b.contact_name}
            {b.notes && ` · “${b.notes}”`}
          </p>
        </div>
        <div className="text-right">
          <Badge tone={tone}>{BOOKING_STATUS[b.status]}</Badge>
          <p className="titulo mt-1 text-lg">{money(b.price)}</p>
          {b.is_paid ? <Badge tone="success">Pagada</Badge> : b.status === "confirmada" && <Badge tone="light">Sin pagar</Badge>}
        </div>
      </div>
      {actions && (b.status === "pendiente" || b.status === "confirmada") && (
        <form action={manageBooking} className="mt-2 flex flex-wrap gap-2">
          <input type="hidden" name="id" value={b.id} />
          {b.status === "pendiente" && <Button name="action" value="confirmada" kind="success" small>Aceptar</Button>}
          {b.status === "pendiente" && <Button name="action" value="rechazada" kind="danger" small>Rechazar</Button>}
          <Button name="action" value="pagada" kind="outline-dark" small>{b.is_paid ? "Marcar no pagada" : "Marcar pagada"}</Button>
          {b.status === "confirmada" && <Button name="action" value="cancelada" kind="outline-dark" small>Cancelar</Button>}
        </form>
      )}
    </li>
  );
}
