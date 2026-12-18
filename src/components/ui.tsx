// Piezas visuales reutilizables con la identidad del escudo.
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { IconStar, Laurel } from "./icons";
import { initials } from "@/lib/labels";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/** Tres estrellas doradas, la del medio más grande. */
export function Stars({ className = "", size = 14 }: { className?: string; size?: number }) {
  return (
    <span className={cx("inline-flex items-end gap-1.5 text-dorado", className)} aria-hidden>
      <IconStar size={size} /><IconStar size={size * 1.35} /><IconStar size={size} />
    </span>
  );
}

/** Separador de sección: estrellas entre filetes dorados. */
export function Divider({ dark = false }: { dark?: boolean }) {
  return (
    <div className="flex items-center gap-3 py-2" aria-hidden>
      <span className={cx("h-px flex-1", dark ? "bg-dorado/40" : "bg-dorado/60")} />
      <Stars size={10} />
      <span className={cx("h-px flex-1", dark ? "bg-dorado/40" : "bg-dorado/60")} />
    </div>
  );
}

/** Encabezado de sección con laureles opcionales. */
export function SectionTitle({ children, action, dark = false, laurels = false, id }: { children: ReactNode; action?: ReactNode; dark?: boolean; laurels?: boolean; id?: string }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3">
      <h2 id={id} className={cx("titulo flex items-center gap-2 text-2xl", dark ? "text-blanco" : "text-negro")}>
        {laurels && <Laurel size={14} className="text-dorado" />}
        {children}
        {laurels && <Laurel size={14} flip className="text-dorado" />}
      </h2>
      {action}
    </div>
  );
}

/** Sección a lo ancho, alternando fondo negro y crema. */
export function Section({ children, dark = false, className = "", ...rest }: { children: ReactNode; dark?: boolean; className?: string } & ComponentProps<"section">) {
  return (
    <section className={cx(dark ? "bg-negro text-blanco" : "bg-crema text-negro", "px-4 py-8", className)} {...rest}>
      <div className="mx-auto max-w-5xl">{children}</div>
    </section>
  );
}

type ButtonKind = "primary" | "secondary" | "ghost" | "danger" | "success" | "whatsapp" | "outline-dark";
const buttonKinds: Record<ButtonKind, string> = {
  primary: "bg-dorado text-negro hover:bg-dorado-claro border border-dorado",
  secondary: "bg-negro text-dorado border border-dorado hover:bg-negro-2",
  "outline-dark": "bg-transparent text-negro border border-negro hover:bg-crema-2",
  ghost: "bg-transparent text-dorado hover:bg-blanco/5",
  danger: "bg-error text-blanco border border-error hover:opacity-90",
  success: "bg-exito text-blanco border border-exito hover:opacity-90",
  whatsapp: "bg-whatsapp text-negro border border-whatsapp hover:brightness-95",
};
export const buttonClass = (kind: ButtonKind = "primary", full = false, small = false) => cx(
  "inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dorado",
  small ? "min-h-10 px-3 text-sm" : "min-h-12 px-5 text-base",
  full && "w-full",
  buttonKinds[kind],
);

export function Button({ kind = "primary", full, small, className, ...p }: ComponentProps<"button"> & { kind?: ButtonKind; full?: boolean; small?: boolean }) {
  return <button className={cx(buttonClass(kind, full, small), className)} {...p} />;
}

export function ButtonLink({ kind = "primary", full, small, className, ...p }: ComponentProps<typeof Link> & { kind?: ButtonKind; full?: boolean; small?: boolean }) {
  return <Link className={cx(buttonClass(kind, full, small), className)} {...p} />;
}

/** Tarjeta clara con doble filete dorado. */
export function Card({ children, className = "", dark = false }: { children: ReactNode; className?: string; dark?: boolean }) {
  return (
    <div className={cx("rounded-xl p-4", dark ? "bg-negro text-blanco escudo-borde" : "bg-blanco/70 escudo-borde-claro", className)}>
      {children}
    </div>
  );
}

type BadgeTone = "gold" | "dark" | "success" | "error" | "light";
const tones: Record<BadgeTone, string> = {
  gold: "bg-dorado text-negro",
  light: "bg-dorado-claro text-negro",
  dark: "bg-negro text-dorado-claro",
  success: "bg-exito text-blanco",
  error: "bg-error text-blanco",
};
export function Badge({ children, tone = "light", className = "" }: { children: ReactNode; tone?: BadgeTone; className?: string }) {
  return <span className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide", tones[tone], className)}>{children}</span>;
}

/** Avatar: foto o iniciales sobre negro con aro dorado. */
export function Avatar({ name, src, size = 44 }: { name: string; src?: string | null; size?: number }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" width={size} height={size} className="shrink-0 rounded-full border-2 border-dorado object-cover" style={{ width: size, height: size }} />
  ) : (
    <span className="titulo inline-flex shrink-0 items-center justify-center rounded-full border-2 border-dorado bg-negro text-dorado"
      style={{ width: size, height: size, fontSize: size * 0.38 }} aria-hidden>
      {initials(name)}
    </span>
  );
}

/** Escudo de equipo: imagen o un escudo generado con sus colores. */
export function TeamCrest({ team, size = 44 }: { team: { name: string; crest_url: string | null; color_primary: string; color_secondary: string }; size?: number }) {
  if (team.crest_url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={team.crest_url} alt="" width={size} height={size} className="shrink-0 rounded-full border-2 border-dorado object-cover" style={{ width: size, height: size }} />;
  }
  return (
    <svg width={size} height={size} viewBox="0 0 40 44" className="shrink-0" aria-hidden>
      <path d="M20 2 4 7v12c0 10 7 18 16 23 9-5 16-13 16-23V7z" fill={team.color_primary} stroke="#D4A63A" strokeWidth="2.5" />
      <path d="M20 2v40c9-5 16-13 16-23V7z" fill={team.color_secondary} opacity="0.9" />
      <text x="20" y="27" textAnchor="middle" fontFamily="Oswald, sans-serif" fontWeight="700" fontSize="13" fill="#D4A63A" stroke="#121212" strokeWidth="0.6">
        {initials(team.name)}
      </text>
    </svg>
  );
}

/** Banda tipo cinta para títulos destacados (torneos, campeones). */
export function Ribbon({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={cx("relative isolate mx-4 inline-block", className)}>
      <div className="cinta titulo px-5 py-1.5 text-center text-lg">{children}</div>
    </div>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-dorado/70 p-6 text-center">
      <Stars className="mb-2" />
      <p className="titulo text-lg">{title}</p>
      {children && <p className="mt-1 text-sm opacity-75">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function PageHeader({ title, subtitle, back, action }: { title: string; subtitle?: ReactNode; back?: string; action?: ReactNode }) {
  return (
    <div className="bg-negro px-4 pb-6 pt-5 text-blanco">
      <div className="mx-auto flex max-w-5xl items-end justify-between gap-3">
        <div>
          {back && <Link href={back} className="mb-2 inline-flex min-h-10 items-center text-sm text-dorado-claro">← Volver</Link>}
          <Stars size={10} className="mb-1 flex" />
          <h1 className="titulo text-3xl text-blanco">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-dorado-claro">{subtitle}</p>}
        </div>
        {action}
      </div>
    </div>
  );
}

export function Skeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="mx-auto max-w-5xl space-y-3 px-4 py-6" aria-busy>
      {Array.from({ length: rows }, (_, i) => <div key={i} className="h-20 animate-pulse rounded-xl bg-crema-2" />)}
    </div>
  );
}

export function Stat({ label, value, dark = false }: { label: string; value: ReactNode; dark?: boolean }) {
  return (
    <div className={cx("rounded-lg p-3 text-center", dark ? "bg-negro-2 border border-dorado/40" : "bg-crema-2")}>
      <div className={cx("titulo text-3xl", dark ? "text-dorado" : "text-negro")}>{value}</div>
      <div className={cx("text-xs font-semibold uppercase tracking-wide", dark ? "text-dorado-claro" : "text-negro/70")}>{label}</div>
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "error" | "success"; children: ReactNode }) {
  const cls = tone === "error" ? "border-error bg-error/10 text-error" : tone === "success" ? "border-exito bg-exito/10 text-exito" : "border-dorado bg-dorado-claro/40 text-negro";
  return <div role={tone === "error" ? "alert" : "status"} className={cx("rounded-lg border px-4 py-3 text-sm font-medium", cls)}>{children}</div>;
}
