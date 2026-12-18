import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { markNotificationsRead } from "@/app/actions/profile";
import { Button, EmptyState, PageHeader, Section, Skeleton } from "@/components/ui";
import { IconBall, IconBell, IconCalendar, IconTrophy, IconUsers } from "@/components/icons";
import { list } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatWhen } from "@/lib/time";
import { LiveRefresh } from "@/components/live-refresh";

export const metadata: Metadata = { title: "Notificaciones" };

const ICONS: Record<string, typeof IconBell> = { invitacion: IconUsers, solicitud: IconUsers, desafio: IconBall, postulacion: IconUsers, reserva: IconCalendar, torneo: IconTrophy };

export default function Page() {
  return (
    <>
      <PageHeader title="Notificaciones" />
      <Suspense fallback={<Skeleton rows={5} />}><Content /></Suspense>
    </>
  );
}

async function Content() {
  const user = await requireUser("/notificaciones");
  const items = (await list("notifications", { user_id: user.id })).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const unread = items.filter((n) => !n.read_at).length;
  return (
    <Section>
      <LiveRefresh table="notifications" filter={`user_id=eq.${user.id}`} />
      {unread > 0 && <form action={markNotificationsRead} className="mb-4"><Button kind="outline-dark" small>Marcar todas como leídas ({unread})</Button></form>}
      {!items.length ? <EmptyState title="No tenés notificaciones" /> : (
        <ul className="space-y-2">
          {items.map((n) => {
            const Icon = ICONS[n.type] ?? IconBell;
            return (
              <li key={n.id}>
                <Link href={n.link ?? "#"} className={`flex gap-3 rounded-xl p-3 ${n.read_at ? "bg-blanco/50" : "escudo-borde-claro bg-blanco"}`}>
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-negro text-dorado"><Icon size={20} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{n.title}</span>
                    {n.body && <span className="block text-sm text-negro/70">{n.body}</span>}
                    <span className="block text-xs text-negro/50">{formatWhen(n.created_at)}</span>
                  </span>
                  {!n.read_at && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-dorado" aria-label="Sin leer" />}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Section>
  );
}
