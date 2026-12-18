"use client";
import { useActionState } from "react";
import { login, register } from "@/app/actions/auth";
import { Check, Chips, Input, Select, type FormState } from "@/components/form";
import { Button, Notice } from "@/components/ui";
import { FEET, LEVELS, POSITIONS, ZONES } from "@/lib/labels";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(login, undefined);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      <Input label="Email" name="email" type="email" autoComplete="email" required />
      <Input label="Contraseña" name="password" type="password" autoComplete="current-password" required />
      <Button full disabled={pending}>{pending ? "Ingresando…" : "Ingresar"}</Button>
    </form>
  );
}

export function RegisterForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(register, undefined);
  if (state?.ok) return <Notice tone="success">{state.ok}</Notice>;
  return (
    <form action={action} className="space-y-5">
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      <fieldset className="space-y-4">
        <legend className="titulo mb-2 text-xl">Tu cuenta</legend>
        <Input label="Email" name="email" type="email" autoComplete="email" required />
        <Input label="Contraseña" name="password" type="password" autoComplete="new-password" minLength={8} required hint="Mínimo 8 caracteres." />
      </fieldset>
      <fieldset className="space-y-4">
        <legend className="titulo mb-2 text-xl">Tu ficha de jugador</legend>
        <Input label="Nombre y apellido" name="full_name" autoComplete="name" required />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Apodo" name="nickname" placeholder="Ej: Chino" />
          <Input label="Fecha de nacimiento" name="birth_date" type="date" />
        </div>
        <Chips label="Posición" name="position" options={POSITIONS} />
        <Chips label="Pie hábil" name="foot" options={FEET} />
        <Chips label="Nivel" name="level" options={LEVELS} />
        <Select label="Zona / barrio" name="zone" options={ZONES} placeholder="Elegí tu barrio" />
        <Input label="WhatsApp (opcional)" name="whatsapp" type="tel" inputMode="tel" placeholder="388 6 123456" hint="Con característica, sin el 0 ni el 15. Ej: 3886123456." />
        <Check name="show_whatsapp" label="Permito que los capitanes vean mi WhatsApp para invitarme a jugar" />
      </fieldset>
      <Button full disabled={pending}>{pending ? "Creando cuenta…" : "Crear cuenta"}</Button>
      <p className="text-center text-xs text-negro/60">La foto la podés subir después desde tu perfil.</p>
    </form>
  );
}
