import "server-only";
import { redirect } from "next/navigation";
import { currentUser } from "./db";

/** Para páginas y acciones que requieren sesión. */
export async function requireUser(next = "/") {
  const user = await currentUser();
  if (!user) redirect(`/ingresar?next=${encodeURIComponent(next)}`);
  return user;
}

export const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
export const opt = (f: FormData, k: string) => str(f, k) || null;
export const num = (f: FormData, k: string) => {
  const v = str(f, k);
  return v === "" ? null : Number(v);
};
