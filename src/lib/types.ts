// Tipos de dominio: reflejan las tablas de supabase/migrations.

export type Position = "arquero" | "defensor" | "mediocampista" | "delantero";
export type Foot = "derecho" | "izquierdo" | "ambos";
export type Level = "principiante" | "intermedio" | "avanzado";
export type Category = "libre" | "mas30" | "mas40" | "femenino" | "mixto";
export type Modality = "f5" | "f7" | "f8" | "f11";
export type MemberRole = "capitan" | "delegado" | "jugador";
export type MemberStatus = "activo" | "invitado" | "solicitado";
export type Surface = "sintetico" | "natural";
export type BookingStatus = "pendiente" | "confirmada" | "rechazada" | "cancelada";
export type PaymentStatus = "sin_pago" | "pendiente" | "aprobado" | "reintegrado";
export type MatchKind = "amistoso" | "torneo";
export type MatchStatus = "abierto" | "propuesto" | "confirmado" | "rechazado" | "jugado" | "cancelado";
export type TournamentFormat = "liga" | "eliminacion" | "grupos_playoffs";
export type TournamentStatus = "inscripcion" | "en_curso" | "finalizado";
export type PostStatus = "abierto" | "cubierto" | "cerrado";
export type ApplicationStatus = "pendiente" | "aceptada" | "rechazada";

export interface AvailabilitySlot { day: number; from: string; to: string }

export interface Profile {
  id: string;
  full_name: string;
  nickname: string | null;
  birth_date: string | null;
  position: Position | null;
  foot: Foot | null;
  level: Level | null;
  zone: string | null;
  avatar_url: string | null;
  whatsapp: string | null;
  show_whatsapp: boolean;
  is_available: boolean;
  availability: AvailabilitySlot[];
  is_admin: boolean;
  created_at?: string;
}

export interface Team {
  id: string;
  name: string;
  slug: string;
  crest_url: string | null;
  color_primary: string;
  color_secondary: string;
  neighborhood: string | null;
  category: Category;
  modality: Modality;
  description: string | null;
  captain_id: string;
  invite_code?: string; // privado: solo lo ven capitán y delegados
  created_at?: string;
}

export interface TeamMember {
  team_id: string;
  player_id: string;
  role: MemberRole;
  status: MemberStatus;
  shirt_number: number | null;
}

export interface Complex {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  address: string;
  neighborhood: string | null;
  lat: number | null;
  lng: number | null;
  whatsapp: string;
  description: string | null;
  photos: string[];
  services: string[];
  opens_at: string; // "HH:MM:SS"
  closes_at: string;
  deposit_amount: number;
  is_featured: boolean;
}

export interface Field {
  id: string;
  complex_id: string;
  name: string;
  modality: Modality;
  surface: Surface;
  is_covered: boolean;
  price_per_hour: number;
  price_night: number | null;
  price_weekend: number | null;
  night_from: string;
  is_active: boolean;
}

export interface FieldBlock {
  id: string;
  field_id: string;
  starts_at: string;
  ends_at: string;
  reason: string | null;
}

export interface Booking {
  id: string;
  field_id: string;
  user_id: string;
  starts_at: string;
  ends_at: string;
  status: BookingStatus;
  price: number;
  is_paid: boolean;
  deposit_amount: number;
  payment_status: PaymentStatus;
  mp_preference_id: string | null;
  mp_payment_id: string | null;
  match_id: string | null;
  contact_name: string | null;
  notes: string | null;
  created_at?: string;
}

export interface Tournament {
  id: string;
  name: string;
  slug: string;
  organizer_id: string;
  complex_id: string | null;
  modality: Modality;
  category: Category;
  format: TournamentFormat;
  max_teams: number;
  entry_fee: number;
  starts_on: string;
  ends_on: string | null;
  rules: string | null;
  status: TournamentStatus;
  points_win: number;
  points_draw: number;
}

export interface TournamentTeam {
  tournament_id: string;
  team_id: string;
  status: "pendiente" | "aceptado" | "rechazado";
  group_name: string | null;
  paid: boolean;
}

export interface Match {
  id: string;
  kind: MatchKind;
  status: MatchStatus;
  home_team_id: string;
  away_team_id: string | null;
  starts_at: string;
  modality: Modality;
  field_id: string | null;
  venue_text: string | null;
  /** Detalle público del aviso "Busco rival" (nivel, quién paga la cancha, etc.). */
  notes?: string | null;
  tournament_id: string | null;
  round: number | null;
  group_name: string | null;
  home_score: number | null;
  away_score: number | null;
  created_by: string | null;
}

export interface MatchGoal {
  id: string;
  match_id: string;
  team_id: string;
  player_id: string | null;
  assist_player_id: string | null;
  minute: number | null;
  own_goal: boolean;
}

export interface MatchCard {
  id: string;
  match_id: string;
  team_id: string;
  player_id: string;
  color: "amarilla" | "roja";
  minute: number | null;
}

export interface MatchPlayer { match_id: string; team_id: string; player_id: string }

export interface PlayerRequest {
  id: string;
  team_id: string;
  created_by: string;
  position: Position | null;
  needed: number;
  starts_at: string;
  field_id: string | null;
  venue_text: string | null;
  zone: string | null;
  level: Level | null;
  modality: Modality;
  notes: string | null;
  status: PostStatus;
  created_at?: string;
}

export interface PlayerRequestApplication {
  request_id: string;
  player_id: string;
  message: string | null;
  status: ApplicationStatus;
}

/** Postulación de un equipo a un partido que busca rival. */
export interface MatchApplication {
  match_id: string;
  team_id: string;
  created_by: string;
  message: string | null;
  status: ApplicationStatus;
  created_at: string;
}

export interface TeamSearchPost {
  id: string;
  player_id: string;
  position: Position | null;
  zone: string | null;
  level: Level | null;
  modality: Modality | null;
  days: number[];
  notes: string | null;
  status: PostStatus;
}

export interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  read_at: string | null;
  created_at: string;
}

export interface Sanction {
  id: string;
  tournament_id: string;
  team_id: string;
  player_id: string;
  matches_suspended: number;
  reason: string | null;
}

export interface FairPlayRating {
  match_id: string;
  rater_team_id: string;
  rated_team_id: string;
  score: number;
  comment: string | null;
}
