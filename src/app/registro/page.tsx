import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "../ingresar/forms";
import { loginWithGoogle } from "@/app/actions/auth";
import { Button, Divider, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Crear cuenta" };

export default function Page() {
  return (
    <>
      <PageHeader title="Crear cuenta" subtitle="Sumate al fútbol de Ledesma." />
      <div className="mx-auto max-w-md space-y-5 px-4 py-6">
        <form action={loginWithGoogle}>
          <input type="hidden" name="next" value="/perfil?bienvenido=1" />
          <Button kind="outline-dark" full>Registrarme con Google</Button>
        </form>
        <Divider />
        <RegisterForm />
        <p className="text-center text-sm">¿Ya tenés cuenta? <Link href="/ingresar" className="font-semibold underline decoration-dorado decoration-2 underline-offset-4">Ingresá</Link></p>
      </div>
    </>
  );
}
