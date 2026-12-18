import type { NextRequest } from "next/server";
import { one } from "@/lib/db";
import { icsFile } from "@/lib/calendar";
import { matchViews } from "@/lib/queries";

// Archivo .ics (con avisos 24 h y 2 h antes) para cualquier app de calendario.
export async function GET(request: NextRequest, ctx: RouteContext<"/api/partidos/[id]/ics">) {
  const { id } = await ctx.params;
  const m = await one("matches", { id });
  if (!m) return new Response("No encontrado", { status: 404 });
  const [v] = await matchViews([m]);
  const body = icsFile({
    uid: m.id, title: `${v.home.name} vs ${v.away?.name ?? "a definir"}`, start: m.starts_at,
    location: v.complex ? `${v.complex.name}, ${v.complex.address}` : m.venue_text ?? undefined,
    url: new URL(`/partidos/${m.id}`, request.url).toString(),
  });
  return new Response(body, { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="partido-${m.id.slice(0, 8)}.ics"` } });
}
