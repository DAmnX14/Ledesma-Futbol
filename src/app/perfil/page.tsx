import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { logout } from "@/app/actions/auth";
import { toggleAvailable } from "@/app/actions/profile";
import { respondMembership } from "@/app/actions/teams";
import { IconCalendar, IconChevron, IconField, IconSettings, IconShield, IconUsers } from "@/components/icons";
import { AvailabilityList, PlayerHero } from "@/components/player";
import { Badge, Button, ButtonLink, Card, Notice, Section, SectionTitle, Skeleton, TeamCrest } from "@/components/ui";
import { list } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { playerStats, teamsOfPlayer } from "@/lib/queries";
import { EditProfileForm } from "./edit-form";

export const metadata: Metadata = { title: "Mi perfil" };

export default function Page({ searchParams }: PageProps<"/perfil">) {
  return <Suspense fallback={<Skeleton rows={5} />}><Content searchParams={searchParams} /></Suspense>;
}

async function Content({ searchParams }: { searchParams: PageProps<"/perfil">["searchParams"] }) {
  const user = await requireUser("/perfil");
  const sp = await searchParams;
  const [stats, memberships, complexes] = await Promise.all([
    playerStats(user.id), teamsOfPlayer(user.id, ["activo", "invitado", "solicitado"]), list("complexes", { owner_id: user.id }),
  ]);
  const invites = memberships.filter((m) => m.status === "invitado");
  const teams = memberships.filter((m) => m.status !== "invitado");
  const links = [
    { href: "/perfil/reservas", label: "Mis reservas", Icon: IconCalendar },
    { href: "/partidos?mios=1", label: "Mis partidos", Icon: IconUsers },
    { href: "/panel", label: complexes.length ? "Panel de mi complejo" : "Registrar mi complejo", Icon: IconField },
    ...(user.is_admin ? [{ href: "/admin", label: "Administración", Icon: IconShield }] : []),
  ];

  return (
    <>
      <PlayerHero p={user} stats={stats} />
      <Section>
        {sp.bienvenido && <div className="mb-4"><Notice tone="success">¡Bienvenido a Ledesma Fútbol! Completá tu ficha para que los capitanes te encuentren.</Notice></div>}
        <Card className="mb-6 flex items-center justify-between gap-3">
          <div>
            <p className="titulo text-lg">{user.is_available ? "Estás disponible" : "No estás disponible"}</p>
            <p className="text-sm text-negro/70">{user.is_available ? "Los capitanes te ven cuando buscan jugadores." : "Activalo para que te inviten a jugar."}</p>
          </div>
          <form action={toggleAvailable}>
            <Button kind={user.is_available ? "success" : "primary"} small aria-pressed={user.is_available}>{user.is_available ? "● Disponible" : "Activar"}</Button>
          </form>
        </Card>

        {invites.length > 0 && (
          <div className="mb-6 space-y-2">
            <SectionTitle>Invitaciones</SectionTitle>
            {invites.map((m) => (
              <Card key={m.team_id} className="flex items-center gap-3">
                <TeamCrest team={m.team} />
                <p className="flex-1 font-semibold">{m.team.name} te invitó a su plantel</p>
                <form action={respondMembership} className="flex gap-2">
                  <input type="hidden" name="team_id" value={m.team_id} />
                  <input type="hidden" name="player_id" value={user.id} />
                  <Button name="accept" value="1" kind="success" small>Aceptar</Button>
                  <Button name="accept" value="0" kind="outline-dark" small>No</Button>
                </form>
              </Card>
            ))}
          </div>
        )}

        <SectionTitle action={<ButtonLink href="/equipos/nuevo" small>+ Crear equipo</ButtonLink>}>Mis equipos</SectionTitle>
        {teams.length ? (
          <ul className="mb-6 space-y-2">
            {teams.map((m) => (
              <li key={m.team_id}>
                <Link href={`/equipos/${m.team.slug}`} className="escudo-borde-claro flex min-h-16 items-center gap-3 rounded-xl bg-blanco/70 px-3 py-2">
                  <TeamCrest team={m.team} size={40} />
                  <span className="flex-1 font-semibold">{m.team.name}</span>
                  {m.status === "solicitado" ? <Badge>Pendiente</Badge> : m.role !== "jugador" && <Badge tone="gold">{m.role === "capitan" ? "Capitán" : "Delegado"}</Badge>}
                  <IconChevron className="text-dorado" />
                </Link>
              </li>
            ))}
          </ul>
        ) : <p className="mb-6 text-sm text-negro/70">Todavía no estás en ningún equipo. <Link href="/equipos" className="font-semibold underline decoration-dorado">Buscá uno</Link> o creá el tuyo.</p>}

        <SectionTitle>Mis horarios</SectionTitle>
        <div className="mb-6"><AvailabilityList p={user} /></div>

        <nav aria-label="Mi cuenta" className="mb-6 overflow-hidden rounded-xl border border-dorado bg-negro">
          {links.map(({ href, label, Icon }) => (
            <Link key={href} href={href} className="flex min-h-14 items-center gap-3 border-b border-dorado/20 px-4 text-blanco last:border-0 hover:bg-negro-2">
              <Icon className="text-dorado" /><span className="flex-1 font-semibold">{label}</span><IconChevron className="text-dorado" />
            </Link>
          ))}
        </nav>

        <details className="mb-6 rounded-xl border border-dorado bg-blanco/70">
          <summary className="flex min-h-14 cursor-pointer items-center gap-3 px-4 font-semibold"><IconSettings className="text-dorado" /> Editar mi ficha</summary>
          <div className="border-t border-dorado/30 p-4"><EditProfileForm p={user} /></div>
        </details>

        <div className="flex gap-2">
          <ButtonLink href={`/jugadores/${user.id}`} kind="outline-dark" full>Ver perfil público</ButtonLink>
          <form action={logout} className="flex-1"><Button kind="outline-dark" full>Salir</Button></form>
        </div>
      </Section>
    </>
  );
}
