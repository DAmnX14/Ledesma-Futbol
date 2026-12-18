"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconBall, IconField, IconHome, IconTrophy, IconUser } from "./icons";

export const NAV = [
  { href: "/", label: "Inicio", Icon: IconHome },
  { href: "/partidos", label: "Partidos", Icon: IconBall },
  { href: "/torneos", label: "Torneos", Icon: IconTrophy },
  { href: "/canchas", label: "Canchas", Icon: IconField },
  { href: "/perfil", label: "Perfil", Icon: IconUser },
];

const isActive = (path: string, href: string) => (href === "/" ? path === "/" : path.startsWith(href));

/** Menú inferior para celular: fondo negro, íconos dorados. */
export function BottomNav() {
  const path = usePathname();
  return (
    <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-40 border-t border-dorado/50 bg-negro pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {NAV.map(({ href, label, Icon }) => {
          const active = isActive(path, href);
          return (
            <li key={href}>
              <Link href={href} aria-current={active ? "page" : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold uppercase tracking-wide ${active ? "text-dorado" : "text-dorado-claro/70"}`}>
                <span className={`flex h-8 w-12 items-center justify-center rounded-full ${active ? "bg-dorado/15" : ""}`}><Icon size={22} /></span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Menú superior en pantallas grandes. */
export function TopNav() {
  const path = usePathname();
  return (
    <nav aria-label="Principal" className="hidden md:block">
      <ul className="flex gap-1">
        {NAV.map(({ href, label }) => (
          <li key={href}>
            <Link href={href} aria-current={isActive(path, href) ? "page" : undefined}
              className={`titulo rounded-md px-3 py-2 text-base ${isActive(path, href) ? "bg-dorado text-negro" : "text-dorado-claro hover:text-dorado"}`}>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
