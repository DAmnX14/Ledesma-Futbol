"use client";
import { useActionState } from "react";
import { createComplex, saveField, updateComplex } from "@/app/actions/complexes";
import { Check, Chips, Input, Select, Textarea, type FormState } from "@/components/form";
import { ImageUpload } from "@/components/image-upload";
import { Button, Notice } from "@/components/ui";
import { MODALITIES, SERVICES, SURFACES, ZONES } from "@/lib/labels";
import type { Complex, Field } from "@/lib/types";

export function ComplexForm({ complex, userId }: { complex?: Complex; userId: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(complex ? updateComplex : createComplex, undefined);
  return (
    <form action={action} className="space-y-4">
      {complex && <input type="hidden" name="complex_id" value={complex.id} />}
      <Input label="Nombre del complejo" name="name" defaultValue={complex?.name} required />
      <Input label="Dirección" name="address" defaultValue={complex?.address} required placeholder="Calle y número, localidad" />
      <Select label="Barrio" name="neighborhood" options={ZONES} placeholder="Elegí el barrio" defaultValue={complex?.neighborhood ?? ""} />
      <Input label="WhatsApp del complejo" name="whatsapp" type="tel" inputMode="tel" required defaultValue={complex?.whatsapp}
        hint="Obligatorio: los jugadores te escriben directo desde la app con un mensaje ya armado." />
      <div className="grid grid-cols-2 gap-3">
        <Input label="Abre" name="opens_at" type="time" defaultValue={complex?.opens_at.slice(0, 5) ?? "16:00"} />
        <Input label="Cierra" name="closes_at" type="time" defaultValue={complex?.closes_at.slice(0, 5) ?? "00:00"} hint="Si cierra después de medianoche, poné 01:00." />
      </div>
      <Chips label="Servicios" name="services" type="checkbox" options={SERVICES} defaultValue={complex?.services ?? []} />
      <Textarea label="Descripción" name="description" defaultValue={complex?.description ?? ""} />
      <div className="grid grid-cols-2 gap-3">
        <Input label="Latitud" name="lat" type="number" step="any" defaultValue={complex?.lat ?? ""} placeholder="-23.806" />
        <Input label="Longitud" name="lng" type="number" step="any" defaultValue={complex?.lng ?? ""} placeholder="-64.789" />
      </div>
      <p className="-mt-2 text-xs text-negro/60">Para la ubicación en el mapa: en Google Maps mantené apretado sobre el complejo y copiá los dos números.</p>
      <Input label="Seña por reserva ($)" name="deposit_amount" type="number" min={0} step={500} defaultValue={complex?.deposit_amount ?? 0}
        hint="Opcional. Queda preparado para cobrarla con Mercado Pago." />
      <ImageUpload bucket="complexes" name="photos" userId={userId} label="Foto principal" current={complex?.photos[0]} />
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      {state?.ok && <Notice tone="success">{state.ok}</Notice>}
      <Button full disabled={pending}>{pending ? "Guardando…" : complex ? "Guardar datos" : "Registrar complejo"}</Button>
    </form>
  );
}

export function FieldForm({ complexId, field }: { complexId: string; field?: Field }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveField, undefined);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="complex_id" value={complexId} />
      {field && <input type="hidden" name="field_id" value={field.id} />}
      <Input label="Nombre" name="name" defaultValue={field?.name ?? ""} placeholder="Ej: Cancha 1" required />
      <Chips label="Tipo" name="modality" options={MODALITIES} defaultValue={field?.modality ?? "f5"} />
      <Chips label="Superficie" name="surface" options={SURFACES} defaultValue={field?.surface ?? "sintetico"} />
      <Check name="is_covered" label="Techada" defaultChecked={field?.is_covered} />
      <div className="grid grid-cols-3 gap-2">
        <Input label="$ Hora" name="price_per_hour" type="number" min={0} step={500} required defaultValue={field?.price_per_hour ?? ""} />
        <Input label="$ Noche" name="price_night" type="number" min={0} step={500} defaultValue={field?.price_night ?? ""} />
        <Input label="$ Finde" name="price_weekend" type="number" min={0} step={500} defaultValue={field?.price_weekend ?? ""} />
      </div>
      <Input label="Precio nocturno desde" name="night_from" type="time" defaultValue={field?.night_from.slice(0, 5) ?? "20:00"} />
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      {state?.ok && <Notice tone="success">{state.ok}</Notice>}
      <Button full small disabled={pending}>{field ? "Guardar cancha" : "Agregar cancha"}</Button>
    </form>
  );
}
