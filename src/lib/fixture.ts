// Generación de fixtures. Funciones puras: devuelven los cruces, sin fechas ni canchas.

export interface Pairing { round: number; home: string; away: string; group?: string }

/** Todos contra todos (método del círculo). Con cantidad impar, uno queda libre por fecha. */
export function roundRobin(teamIds: string[], group?: string): Pairing[] {
  const teams = [...teamIds];
  if (teams.length < 2) return [];
  if (teams.length % 2) teams.push("__libre__");
  const n = teams.length;
  const out: Pairing[] = [];
  for (let r = 0; r < n - 1; r++) {
    for (let i = 0; i < n / 2; i++) {
      const a = teams[i], b = teams[n - 1 - i];
      if (a === "__libre__" || b === "__libre__") continue;
      // alterna localía para que nadie sea siempre local
      out.push(r % 2 === 0 ? { round: r + 1, home: a, away: b, group } : { round: r + 1, home: b, away: a, group });
    }
    teams.splice(1, 0, teams.pop()!);
  }
  return out;
}

/** Primera ronda de eliminación directa. Si no es potencia de 2, los primeros pasan directo ("bye"). */
export function knockoutFirstRound(teamIds: string[]): { pairings: Pairing[]; byes: string[] } {
  let size = 1;
  while (size < teamIds.length) size *= 2;
  const byesCount = size - teamIds.length;
  const byes = teamIds.slice(0, byesCount);
  const rest = teamIds.slice(byesCount);
  const pairings: Pairing[] = [];
  for (let i = 0; i < rest.length / 2; i++) pairings.push({ round: 1, home: rest[i], away: rest[rest.length - 1 - i] });
  return { pairings, byes };
}

/** Reparte equipos en grupos (de a 4 como máximo) y arma todos contra todos dentro de cada grupo. */
export function groups(teamIds: string[]): { name: string; teams: string[] }[] {
  const count = Math.max(2, Math.ceil(teamIds.length / 4));
  const gs = Array.from({ length: count }, (_, i) => ({ name: String.fromCharCode(65 + i), teams: [] as string[] }));
  teamIds.forEach((t, i) => {
    // reparto en "serpentina" para equilibrar
    const row = Math.floor(i / count);
    const idx = row % 2 === 0 ? i % count : count - 1 - (i % count);
    gs[idx].teams.push(t);
  });
  return gs;
}

/** Nombre de la ronda según cuántos equipos quedan. */
export function roundName(teamsLeft: number) {
  return teamsLeft === 2 ? "Final" : teamsLeft === 4 ? "Semifinal" : teamsLeft === 8 ? "Cuartos de final" : teamsLeft === 16 ? "Octavos de final" : `Ronda de ${teamsLeft}`;
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
