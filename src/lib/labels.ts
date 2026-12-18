import type { Category, Level, Modality, Position, Foot, Surface, BookingStatus, MatchStatus, TournamentFormat, TournamentStatus } from "./types";

export const POSITIONS: Record<Position, string> = { arquero: "Arquero", defensor: "Defensor", mediocampista: "Mediocampista", delantero: "Delantero" };
export const LEVELS: Record<Level, string> = { principiante: "Principiante", intermedio: "Intermedio", avanzado: "Avanzado" };
export const FEET: Record<Foot, string> = { derecho: "Derecho", izquierdo: "Izquierdo", ambos: "Ambos" };
export const CATEGORIES: Record<Category, string> = { libre: "Libre", mas30: "+30", mas40: "+40", femenino: "Femenino", mixto: "Mixto" };
export const MODALITIES: Record<Modality, string> = { f5: "Fútbol 5", f7: "Fútbol 7", f8: "Fútbol 8", f11: "Fútbol 11" };
export const SURFACES: Record<Surface, string> = { sintetico: "Sintético", natural: "Césped natural" };
export const SERVICES: Record<string, string> = {
  vestuarios: "Vestuarios", estacionamiento: "Estacionamiento", buffet: "Buffet", iluminacion: "Iluminación", parrilla: "Parrilla",
};
export const BOOKING_STATUS: Record<BookingStatus, string> = { pendiente: "Pendiente", confirmada: "Confirmada", rechazada: "Rechazada", cancelada: "Cancelada" };
export const MATCH_STATUS: Record<MatchStatus, string> = {
  abierto: "Desafío abierto", propuesto: "Esperando respuesta", confirmado: "Confirmado", rechazado: "Rechazado", jugado: "Jugado", cancelado: "Cancelado",
};
export const FORMATS: Record<TournamentFormat, string> = { liga: "Liga (todos contra todos)", eliminacion: "Eliminación directa", grupos_playoffs: "Grupos + playoffs" };
export const TOURNAMENT_STATUS: Record<TournamentStatus, string> = { inscripcion: "Inscripción abierta", en_curso: "En curso", finalizado: "Finalizado" };

export const ZONES = [
  "Centro", "Barrio Ledesma", "La Loma", "Barrio Jardín", "Barrio San Martín", "Barrio Belgrano",
  "Calilegua", "Fraile Pintado", "Caimancito", "Yuto", "El Talar",
];

export const money = (n: number) => `$${Math.round(n).toLocaleString("es-AR")}`;

export function displayName(p: { nickname: string | null; full_name: string }) {
  return p.nickname ? `${p.full_name.split(" ")[0]} "${p.nickname}"` : p.full_name;
}

export function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
}

/** Link de WhatsApp con mensaje ya escrito. */
export function whatsappLink(number: string, text: string) {
  return `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
}

export function slugify(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
