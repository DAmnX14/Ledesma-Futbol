// Enlaces para agregar un partido al calendario.
const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

export function googleCalendarUrl(e: { title: string; start: string; minutes?: number; location?: string; details?: string }) {
  const end = new Date(new Date(e.start).getTime() + (e.minutes ?? 60) * 60_000).toISOString();
  const p = new URLSearchParams({ action: "TEMPLATE", text: e.title, dates: `${stamp(e.start)}/${stamp(end)}`, ctz: "America/Argentina/Jujuy" });
  if (e.location) p.set("location", e.location);
  if (e.details) p.set("details", e.details);
  return `https://calendar.google.com/calendar/render?${p}`;
}

export function icsFile(e: { uid: string; title: string; start: string; minutes?: number; location?: string; url?: string }) {
  const end = new Date(new Date(e.start).getTime() + (e.minutes ?? 60) * 60_000).toISOString();
  const esc = (s: string) => s.replace(/([,;\\])/g, "\\$1").replace(/\n/g, "\\n");
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Ledesma Futbol//ES", "BEGIN:VEVENT",
    `UID:${e.uid}@ledesmafutbol`, `DTSTAMP:${stamp(new Date().toISOString())}`, `DTSTART:${stamp(e.start)}`, `DTEND:${stamp(end)}`,
    `SUMMARY:${esc(e.title)}`, e.location ? `LOCATION:${esc(e.location)}` : "", e.url ? `URL:${e.url}` : "",
    "BEGIN:VALARM", "TRIGGER:-PT2H", "ACTION:DISPLAY", "DESCRIPTION:Partido en 2 horas", "END:VALARM",
    "BEGIN:VALARM", "TRIGGER:-PT24H", "ACTION:DISPLAY", "DESCRIPTION:Partido mañana", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ].filter(Boolean).join("\r\n");
}
