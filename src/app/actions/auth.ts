"use server";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { DEMO_COOKIE, isDemo, one } from "@/lib/db";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/components/form";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const safeNext = (n: string) => (n.startsWith("/") && !n.startsWith("//") ? n : "/");

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const next = safeNext(str(form, "next"));
  if (isDemo) return { error: "En modo demo elegí un usuario de prueba más abajo." };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: str(form, "email"), password: str(form, "password") });
  if (error) return { error: error.message === "Invalid login credentials" ? "Email o contraseña incorrectos." : error.message };
  redirect(next);
}

export async function register(_: FormState, form: FormData): Promise<FormState> {
  const email = str(form, "email"), password = str(form, "password"), full_name = str(form, "full_name");
  if (!full_name) return { error: "Poné tu nombre y apellido." };
  if (password.length < 8) return { error: "La contraseña tiene que tener al menos 8 caracteres." };
  if (isDemo) return { error: "El registro necesita Supabase configurado. En modo demo usá un usuario de prueba." };
  const whatsapp = str(form, "whatsapp").replace(/\D/g, "");
  const supabase = await createClient();
  const origin = (await headers()).get("origin") ?? "";
  const { data, error } = await supabase.auth.signUp({
    email, password,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=/perfil`,
      // El trigger handle_new_user copia estos datos al perfil
      data: {
        full_name, nickname: str(form, "nickname"), birth_date: str(form, "birth_date"),
        position: str(form, "position"), foot: str(form, "foot"), level: str(form, "level"), zone: str(form, "zone"),
        whatsapp, show_whatsapp: form.get("show_whatsapp") === "on" && Boolean(whatsapp),
      },
    },
  });
  if (error) return { error: error.message.includes("registered") ? "Ya existe una cuenta con ese email." : error.message };
  if (!data.session) return { ok: "¡Listo! Te mandamos un email para confirmar tu cuenta." };
  redirect("/perfil?bienvenido=1");
}

export async function loginWithGoogle(form: FormData) {
  const next = safeNext(str(form, "next"));
  if (isDemo) redirect("/ingresar?error=demo");
  const supabase = await createClient();
  const origin = (await headers()).get("origin") ?? "";
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error || !data.url) redirect("/ingresar?error=google");
  redirect(data.url);
}

export async function logout() {
  if (isDemo) (await cookies()).delete(DEMO_COOKIE);
  else await (await createClient()).auth.signOut();
  redirect("/");
}

/** Solo modo demo: entrar como uno de los usuarios de prueba. */
export async function demoLogin(form: FormData) {
  if (!isDemo) redirect("/ingresar");
  const id = str(form, "user");
  if (!(await one("profiles", { id }))) redirect("/ingresar");
  (await cookies()).set(DEMO_COOKIE, id, { httpOnly: true, sameSite: "lax", path: "/" });
  redirect(safeNext(str(form, "next")));
}
