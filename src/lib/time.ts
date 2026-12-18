// Todo el fútbol de Ledesma se juega en hora de Jujuy (UTC-3, sin horario de verano).
export const TZ = "America/Argentina/Jujuy";
export const TZ_OFFSET = "-03:00";
const OFFSET_MS = 3 * 60 * 60 * 1000;

/** Fecha local de Jujuy "YYYY-MM-DD" para un instante dado. */
export function localDate(d: Date | string = new Date()): string {
  const t = new Date(typeof d === "string" ? d : d.getTime());
  return new Date(t.getTime() - OFFSET_MS).toISOString().slice(0, 10);
}

/** Hora local "HH:MM". */
export function localTime(d: Date | string): string {
  return new Date(new Date(d).getTime() - OFFSET_MS).toISOString().slice(11, 16);
}

/** Construye un instante ISO a partir de fecha y hora locales de Jujuy. */
export function toInstant(date: string, time: string): string {
  return new Date(`${date}T${time.slice(0, 5)}:00${TZ_OFFSET}`).toISOString();
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Día de la semana (0 = domingo) de una fecha local. */
export function weekday(date: string): number {
  return new Date(`${date}T12:00:00Z`).getUTCDay();
}

/** Resuelve fechas relativas del seed: "@D+3 21:00" → ISO, "@D-21" → "YYYY-MM-DD". */
export function resolveRelative(value: string, today = localDate()): string {
  const m = /^@D([+-]\d+)(?: (\d{2}:\d{2}))?$/.exec(value);
  if (!m) return value;
  const date = addDays(today, Number(m[1]));
  return m[2] ? toInstant(date, m[2]) : date;
}

const DAYS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const DAYS_SHORT = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

export const dayName = (n: number) => DAYS[n];
export const dayShort = (n: number) => DAYS_SHORT[n];

/** "jueves 21/12 · 21:00 hs" — con "Hoy" y "Mañana" cuando corresponde. */
export function formatWhen(iso: string, now = new Date()): string {
  const date = localDate(iso);
  const today = localDate(now);
  const label = date === today ? "Hoy" : date === addDays(today, 1) ? "Mañana" : date === addDays(today, -1) ? "Ayer"
    : `${DAYS[weekday(date)][0].toUpperCase()}${DAYS[weekday(date)].slice(1)} ${date.slice(8, 10)}/${date.slice(5, 7)}`;
  return `${label} · ${localTime(iso)} hs`;
}

export function formatDate(date: string): string {
  const d = date.slice(0, 10);
  return `${Number(d.slice(8, 10))} ${MONTHS[Number(d.slice(5, 7)) - 1]}`;
}

export function formatDay(date: string): { dow: string; day: string; month: string } {
  return { dow: DAYS_SHORT[weekday(date)], day: String(Number(date.slice(8, 10))), month: MONTHS[Number(date.slice(5, 7)) - 1] };
}

export function age(birth: string | null): number | null {
  if (!birth) return null;
  const b = new Date(birth);
  const n = new Date();
  let a = n.getFullYear() - b.getFullYear();
  if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--;
  return a;
}
