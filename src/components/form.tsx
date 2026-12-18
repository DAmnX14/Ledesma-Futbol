// Campos de formulario grandes y legibles (pensados para el pulgar y para leer al sol).
import type { ComponentProps, ReactNode } from "react";

const inputCls = "min-h-12 w-full rounded-lg border border-negro/25 bg-blanco px-3 text-base text-negro placeholder:text-negro/40 focus:border-dorado focus:outline-2 focus:outline-dorado";

export function Field({ label, hint, children, htmlFor }: { label: string; hint?: ReactNode; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-semibold">{label}</label>
      {children}
      {hint && <p className="text-xs text-negro/60">{hint}</p>}
    </div>
  );
}

export function Input({ label, hint, name, ...p }: ComponentProps<"input"> & { label: string; hint?: ReactNode; name: string }) {
  return <Field label={label} hint={hint} htmlFor={name}><input id={name} name={name} className={inputCls} {...p} /></Field>;
}

export function Textarea({ label, hint, name, ...p }: ComponentProps<"textarea"> & { label: string; hint?: ReactNode; name: string }) {
  return <Field label={label} hint={hint} htmlFor={name}><textarea id={name} name={name} rows={4} className={`${inputCls} py-2`} {...p} /></Field>;
}

export function Select({ label, hint, name, options, placeholder, ...p }: ComponentProps<"select"> & { label: string; hint?: ReactNode; name: string; options: Record<string, string> | string[]; placeholder?: string }) {
  const entries = Array.isArray(options) ? options.map((o) => [o, o]) : Object.entries(options);
  return (
    <Field label={label} hint={hint} htmlFor={name}>
      <select id={name} name={name} className={inputCls} {...p}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {entries.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </Field>
  );
}

export function Check({ label, name, ...p }: ComponentProps<"input"> & { label: ReactNode; name: string }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border border-negro/15 bg-blanco px-3">
      <input type="checkbox" name={name} className="h-5 w-5 accent-[#D4A63A]" {...p} />
      <span className="text-sm">{label}</span>
    </label>
  );
}

/** Grupo de opciones tipo "chip" (radio o checkbox). */
export function Chips({ label, name, options, type = "radio", defaultValue }: { label: string; name: string; options: Record<string, string>; type?: "radio" | "checkbox"; defaultValue?: string | string[] }) {
  const selected = Array.isArray(defaultValue) ? defaultValue : defaultValue ? [defaultValue] : [];
  return (
    <fieldset className="space-y-1.5">
      <legend className="text-sm font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {Object.entries(options).map(([v, l]) => (
          <label key={v} className="cursor-pointer">
            <input type={type} name={name} value={v} defaultChecked={selected.includes(v)} className="peer sr-only" />
            <span className="inline-flex min-h-11 items-center rounded-full border border-negro/25 bg-blanco px-4 text-sm font-semibold peer-checked:border-dorado peer-checked:bg-negro peer-checked:text-dorado peer-focus-visible:outline-2 peer-focus-visible:outline-dorado">{l}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export type FormState = { error?: string; ok?: string } | undefined;
