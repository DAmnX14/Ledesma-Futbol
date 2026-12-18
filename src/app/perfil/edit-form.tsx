"use client";
import { useActionState } from "react";
import { updateProfile } from "@/app/actions/profile";
import { Check, Chips, Input, Select, type FormState } from "@/components/form";
import { ImageUpload } from "@/components/image-upload";
import { Button, Notice } from "@/components/ui";
import { FEET, LEVELS, POSITIONS, ZONES } from "@/lib/labels";
import { dayName } from "@/lib/time";
import type { Profile } from "@/lib/types";

export function EditProfileForm({ p }: { p: Profile }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateProfile, undefined);
  const slot = (d: number) => p.availability.find((s) => s.day === d);
  return (
    <form action={action} className="space-y-5">
      <ImageUpload bucket="avatars" name="avatar_url" userId={p.id} label="Foto" current={p.avatar_url} />
      <Input label="Nombre y apellido" name="full_name" defaultValue={p.full_name} required />
      <div className="grid grid-cols-2 gap-3">
        <Input label="Apodo" name="nickname" defaultValue={p.nickname ?? ""} />
        <Input label="Fecha de nacimiento" name="birth_date" type="date" defaultValue={p.birth_date ?? ""} />
      </div>
      <Chips label="Posición" name="position" options={POSITIONS} defaultValue={p.position ?? undefined} />
      <Chips label="Pie hábil" name="foot" options={FEET} defaultValue={p.foot ?? undefined} />
      <Chips label="Nivel" name="level" options={LEVELS} defaultValue={p.level ?? undefined} />
      <Select label="Zona / barrio" name="zone" options={ZONES} placeholder="Elegí tu barrio" defaultValue={p.zone ?? ""} />
      <Input label="WhatsApp" name="whatsapp" type="tel" inputMode="tel" defaultValue={p.whatsapp ?? ""} hint="Ej: 3886123456" />
      <Check name="show_whatsapp" defaultChecked={p.show_whatsapp} label="Mostrar mi WhatsApp a los capitanes" />

      <fieldset className="space-y-2">
        <legend className="titulo mb-1 text-xl">Disponibilidad</legend>
        <Check name="is_available" defaultChecked={p.is_available} label={<><b>Disponible para jugar</b> — aparezco en las búsquedas de los capitanes</>} />
        <p className="text-sm text-negro/70">¿Qué días y en qué horario podés jugar?</p>
        <div className="space-y-2">
          {[1, 2, 3, 4, 5, 6, 0].map((d) => (
            <div key={d} className="flex items-center gap-2 rounded-lg border border-negro/15 bg-blanco px-3 py-2">
              <label className="flex min-h-10 w-28 items-center gap-2 text-sm font-semibold capitalize">
                <input type="checkbox" name={`day_${d}`} defaultChecked={Boolean(slot(d))} className="h-5 w-5 accent-[#D4A63A]" />
                {dayName(d)}
              </label>
              <input aria-label={`Desde (${dayName(d)})`} type="time" name={`from_${d}`} defaultValue={slot(d)?.from ?? "20:00"} className="min-h-10 flex-1 rounded border border-negro/20 px-2" />
              <span aria-hidden>a</span>
              <input aria-label={`Hasta (${dayName(d)})`} type="time" name={`to_${d}`} defaultValue={slot(d)?.to ?? "23:00"} className="min-h-10 flex-1 rounded border border-negro/20 px-2" />
            </div>
          ))}
        </div>
      </fieldset>

      {state?.error && <Notice tone="error">{state.error}</Notice>}
      {state?.ok && <Notice tone="success">{state.ok}</Notice>}
      <Button full disabled={pending}>{pending ? "Guardando…" : "Guardar cambios"}</Button>
    </form>
  );
}
