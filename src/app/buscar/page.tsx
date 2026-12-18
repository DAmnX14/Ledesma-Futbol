import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { closeTeamSearch, createTeamSearch } from "@/app/actions/requests";
import { RequestCard } from "@/components/cards";
import { Chips, Select, Textarea } from "@/components/form";
import { WhatsappButton } from "@/components/player";
import { Avatar, Badge, Button, ButtonLink, Card, EmptyState, Notice, PageHeader, Skeleton } from "@/components/ui";
import { currentUser, list } from "@/lib/db";
import { LEVELS, MODALITIES, POSITIONS, ZONES } from "@/lib/labels";
import { managedTeams, openRequests } from "@/lib/queries";
import { dayShort, localTime, weekday, localDate } from "@/lib/time";

export const metadata: Metadata = { title: "Me falta uno" };

export default function Page({ searchParams }: PageProps<"/buscar">) {
  return (
    <>
      <PageHeader title="Me falta uno" subtitle="Equipos que buscan jugadores y jugadores que buscan equipo." />
      <Suspense fallback={<Skeleton rows={5} />}><Content searchParams={searchParams} /></Suspense>
    </>
  );
}

const sel = "min-h-11 rounded-lg border border-negro/25 bg-blanco px-2 text-sm";
const FRANJAS: Record<string, [string, string]> = { manana: ["06:00", "13:00"], tarde: ["13:00", "19:00"], noche: ["19:00", "24:00"] };

async function Content({ searchParams }: { searchParams: PageProps<"/buscar">["searchParams"] }) {
  const sp = await searchParams;
  const pick = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const tab = pick("tab") === "equipo" ? "equipo" : "avisos";
  const me = await currentUser();
  const tabs = (
    <nav aria-label="Secciones" className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-negro p-1">
      {[["avisos", "Equipos buscan"], ["equipo", "Busco equipo"]].map(([id, label]) => (
        <Link key={id} href={`/buscar?tab=${id}`} aria-current={tab === id ? "page" : undefined}
          className={`titulo flex min-h-11 items-center justify-center rounded-lg ${tab === id ? "bg-dorado text-negro" : "text-dorado-claro"}`}>{label}</Link>
      ))}
    </nav>
  );

  if (tab === "equipo") {
    const [posts, profiles, myTeams] = await Promise.all([list("team_search_posts", { status: "abierto" }), list("profiles"), me ? managedTeams(me.id) : []]);
    const P = new Map(profiles.map((p) => [p.id, p]));
    return (
      <div className="mx-auto max-w-5xl px-4 py-5">
        {tabs}
        {sp.publicado && <div className="mb-4"><Notice tone="success">Listo, los capitanes ya pueden ver que buscás equipo.</Notice></div>}
        {me && !posts.some((p) => p.player_id === me.id) && (
          <details className="mb-5 rounded-xl border border-dorado bg-blanco/70">
            <summary className="titulo min-h-14 cursor-pointer px-4 py-4 text-lg">+ Publicar que busco equipo</summary>
            <form action={createTeamSearch} className="space-y-4 border-t border-dorado/30 p-4">
              <Chips label="Posición" name="position" options={POSITIONS} defaultValue={me.position ?? undefined} />
              <Select label="Zona" name="zone" options={ZONES} defaultValue={me.zone ?? ""} placeholder="Cualquiera" />
              <Chips label="Modalidad" name="modality" options={MODALITIES} defaultValue="f5" />
              <Chips label="Días" name="days" type="checkbox" options={Object.fromEntries([1, 2, 3, 4, 5, 6, 0].map((d) => [String(d), dayShort(d)]))} />
              <Textarea label="Contá un poco" name="notes" placeholder="Ej: Juego de volante, busco equipo para los jueves." />
              <Button full>Publicar</Button>
            </form>
          </details>
        )}
        {!posts.length ? <EmptyState title="Nadie está buscando equipo ahora" /> : (
          <ul className="grid gap-3 md:grid-cols-2">
            {posts.map((post) => {
              const p = P.get(post.player_id);
              if (!p) return null;
              return (
                <li key={post.id}><Card>
                  <Link href={`/jugadores/${p.id}`} className="flex items-center gap-3">
                    <Avatar name={p.full_name} src={p.avatar_url} />
                    <div><p className="font-semibold">{p.nickname ?? p.full_name}</p><p className="text-xs text-negro/60">{post.zone}</p></div>
                  </Link>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {post.position && <Badge tone="dark">{POSITIONS[post.position]}</Badge>}
                    {post.level && <Badge>{LEVELS[post.level]}</Badge>}
                    {post.modality && <Badge>{MODALITIES[post.modality]}</Badge>}
                    {post.days.map((d) => <Badge key={d} tone="gold">{dayShort(d)}</Badge>)}
                  </div>
                  {post.notes && <p className="mt-2 text-sm">{post.notes}</p>}
                  <div className="mt-3 space-y-2">
                    {myTeams.length > 0 && p.whatsapp && <WhatsappButton number={p.whatsapp} text={`Hola ${p.nickname ?? p.full_name.split(" ")[0]}! Vi en Ledesma Fútbol que buscás equipo. Somos ${myTeams[0].name}, ¿te sumás?`} label="Contactar" />}
                    {myTeams.length > 0 && <ButtonLink href={`/jugadores/${p.id}`} kind="outline-dark" full small>Invitar a mi equipo</ButtonLink>}
                    {me?.id === p.id && <form action={closeTeamSearch}><input type="hidden" name="id" value={post.id} /><Button kind="outline-dark" full small>Ya conseguí equipo</Button></form>}
                  </div>
                </Card></li>
              );
            })}
          </ul>
        )}
      </div>
    );
  }

  const position = pick("posicion"), zone = pick("zona"), level = pick("nivel"), day = pick("dia"), franja = pick("horario");
  const reqs = (await openRequests()).filter(({ request: r }) =>
    (!position || r.position === position || r.position === null)
    && (!zone || r.zone === zone)
    && (!level || r.level === level || r.level === null)
    && (!day || weekday(localDate(r.starts_at)) === Number(day))
    && (!franja || (localTime(r.starts_at) >= FRANJAS[franja][0] && localTime(r.starts_at) < FRANJAS[franja][1])));
  const canPost = me ? (await managedTeams(me.id)).length > 0 : false;

  return (
    <div className="mx-auto max-w-5xl px-4 py-5">
      {tabs}
      {canPost && <ButtonLink href="/buscar/nuevo" full className="mb-4">+ Publicar &quot;Me falta uno&quot;</ButtonLink>}
      <form className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-6" aria-label="Filtros">
        <select name="posicion" defaultValue={position} className={sel} aria-label="Posición"><option value="">Posición</option>{Object.entries(POSITIONS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <select name="dia" defaultValue={day} className={sel} aria-label="Día"><option value="">Día</option>{[1, 2, 3, 4, 5, 6, 0].map((d) => <option key={d} value={d}>{dayShort(d)}</option>)}</select>
        <select name="horario" defaultValue={franja} className={sel} aria-label="Horario"><option value="">Horario</option><option value="manana">Mañana</option><option value="tarde">Tarde</option><option value="noche">Noche</option></select>
        <select name="zona" defaultValue={zone} className={sel} aria-label="Zona"><option value="">Zona</option>{ZONES.map((z) => <option key={z}>{z}</option>)}</select>
        <select name="nivel" defaultValue={level} className={sel} aria-label="Nivel"><option value="">Nivel</option>{Object.entries(LEVELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <button className="min-h-11 rounded-lg bg-negro font-semibold text-dorado">Filtrar</button>
      </form>
      {reqs.length ? <div className="grid gap-3 md:grid-cols-2">{reqs.map((r) => <RequestCard key={r.request.id} {...r} />)}</div>
        : <EmptyState title="No hay avisos con esos filtros" action={<ButtonLink href="/buscar" kind="outline-dark">Ver todos</ButtonLink>} />}
      <p className="mt-6 text-center text-sm"><Link href="/jugadores" className="font-semibold underline decoration-dorado">¿Sos capitán? Mirá los jugadores disponibles →</Link></p>
    </div>
  );
}
