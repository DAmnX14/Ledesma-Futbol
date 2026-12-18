"use client";
import { useActionState, useState } from "react";
import { createTeam, updateTeam } from "@/app/actions/teams";
import { Chips, Input, Select, Textarea, type FormState } from "@/components/form";
import { ImageUpload } from "@/components/image-upload";
import { Button, Notice, TeamCrest } from "@/components/ui";
import { CATEGORIES, MODALITIES, ZONES } from "@/lib/labels";
import type { Team } from "@/lib/types";

export function TeamForm({ team, userId }: { team?: Team; userId: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(team ? updateTeam : createTeam, undefined);
  const [name, setName] = useState(team?.name ?? "");
  const [c1, setC1] = useState(team?.color_primary ?? "#121212");
  const [c2, setC2] = useState(team?.color_secondary ?? "#D4A63A");
  return (
    <form action={action} className="space-y-5">
      {team && <input type="hidden" name="team_id" value={team.id} />}
      <div className="flex items-center gap-4 rounded-xl bg-negro p-4">
        <TeamCrest team={{ name: name || "Mi equipo", crest_url: team?.crest_url ?? null, color_primary: c1, color_secondary: c2 }} size={64} />
        <p className="titulo text-2xl text-blanco">{name || "Mi equipo"}</p>
      </div>
      <Input label="Nombre del equipo" name="name" required minLength={3} value={name} onChange={(e) => setName(e.target.value)} />
      <ImageUpload bucket="crests" name="crest_url" userId={userId} label="Escudo (opcional)" current={team?.crest_url} />
      <div className="grid grid-cols-2 gap-3">
        <label className="space-y-1.5 text-sm font-semibold">Color principal
          <input type="color" name="color_primary" value={c1} onChange={(e) => setC1(e.target.value)} className="block h-12 w-full rounded-lg border border-negro/25" />
        </label>
        <label className="space-y-1.5 text-sm font-semibold">Color secundario
          <input type="color" name="color_secondary" value={c2} onChange={(e) => setC2(e.target.value)} className="block h-12 w-full rounded-lg border border-negro/25" />
        </label>
      </div>
      <Select label="Barrio" name="neighborhood" options={ZONES} placeholder="Elegí el barrio" defaultValue={team?.neighborhood ?? ""} />
      <Chips label="Categoría" name="category" options={CATEGORIES} defaultValue={team?.category ?? "libre"} />
      <Chips label="Modalidad" name="modality" options={MODALITIES} defaultValue={team?.modality ?? "f5"} />
      <Textarea label="Descripción" name="description" defaultValue={team?.description ?? ""} placeholder="¿Cuándo juegan? ¿Qué buscan?" />
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      {state?.ok && <Notice tone="success">{state.ok}</Notice>}
      <Button full disabled={pending}>{pending ? "Guardando…" : team ? "Guardar cambios" : "Crear equipo"}</Button>
    </form>
  );
}
