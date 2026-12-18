// Junta migraciones + datos de ejemplo en un solo archivo para pegar en el SQL Editor de Supabase.
// Uso: npm run db:bundle
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
const dir = new URL("../supabase/migrations/", import.meta.url);
const parts = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()
  .map((f) => `-- ===== ${f} =====\n${readFileSync(new URL(f, dir), "utf8")}`);
parts.push(`-- ===== seed.sql =====\n${readFileSync(new URL("../supabase/seed.sql", import.meta.url), "utf8")}`);
writeFileSync(new URL("../supabase/instalar-todo.sql", import.meta.url),
  `-- Ledesma Fútbol · instalación completa (tablas, seguridad, recordatorios y datos de ejemplo)\n-- Pegar entero en un proyecto de Supabase NUEVO y vacío → SQL Editor → Run.\n-- Generado con npm run db:bundle: no editar a mano.\n\n${parts.join("\n\n")}`);
console.log("supabase/instalar-todo.sql generado");
