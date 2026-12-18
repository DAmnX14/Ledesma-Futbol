import Link from "next/link";
import { currentUser, isDemo, list } from "@/lib/db";
import { IconBell } from "./icons";
import { Avatar, ButtonLink } from "./ui";

export async function HeaderUser() {
  const user = await currentUser();
  if (!user) {
    return (
      <div className="flex items-center gap-2">
        {isDemo && <span className="hidden rounded bg-dorado-claro px-2 py-0.5 text-xs font-bold text-negro sm:inline">DEMO</span>}
        <ButtonLink href="/ingresar" small>Ingresar</ButtonLink>
      </div>
    );
  }
  const unread = (await list("notifications", { user_id: user.id })).filter((n) => !n.read_at).length;
  return (
    <div className="flex items-center gap-1">
      {isDemo && <span className="hidden rounded bg-dorado-claro px-2 py-0.5 text-xs font-bold text-negro sm:inline">DEMO</span>}
      <Link href="/notificaciones" className="relative flex h-12 w-12 items-center justify-center text-dorado" aria-label={`Notificaciones${unread ? `: ${unread} sin leer` : ""}`}>
        <IconBell />
        {unread > 0 && (
          <span className="absolute right-1.5 top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-dorado px-1 text-xs font-bold text-negro">{unread}</span>
        )}
      </Link>
      <Link href="/perfil" aria-label="Mi perfil" className="flex h-12 w-12 items-center justify-center">
        <Avatar name={user.full_name} src={user.avatar_url} size={36} />
      </Link>
    </div>
  );
}
