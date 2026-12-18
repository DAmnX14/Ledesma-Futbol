"use client";
import { useState } from "react";
import { createClient, hasSupabase } from "@/lib/supabase/client";

/**
 * Sube una imagen a Supabase Storage (bucket público) dentro de la carpeta del usuario
 * y deja la URL en un input oculto para el formulario. En modo demo no se muestra.
 */
export function ImageUpload({ bucket, name, userId, label, current }: { bucket: "avatars" | "crests" | "complexes"; name: string; userId: string; label: string; current?: string | null }) {
  const [url, setUrl] = useState(current ?? "");
  const [status, setStatus] = useState<"idle" | "uploading" | "error">("idle");
  if (!hasSupabase) return null;

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setStatus("error"); return; }
    setStatus("uploading");
    const supabase = createClient();
    const path = `${userId}/${Date.now()}-${file.name.replace(/[^a-z0-9.]/gi, "_")}`;
    const { error } = await supabase.storage.from(bucket).upload(path, file, { upsert: false, contentType: file.type });
    if (error) { setStatus("error"); return; }
    setUrl(supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl);
    setStatus("idle");
  }

  return (
    <div className="space-y-1.5">
      <span className="block text-sm font-semibold">{label}</span>
      <div className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {url && <img src={url} alt="" className="h-16 w-16 rounded-full border-2 border-dorado object-cover" />}
        <label className="inline-flex min-h-12 cursor-pointer items-center rounded-lg border border-negro bg-transparent px-4 text-sm font-semibold hover:bg-crema-2">
          {status === "uploading" ? "Subiendo…" : url ? "Cambiar imagen" : "Subir imagen"}
          <input type="file" accept="image/*" className="sr-only" onChange={onChange} />
        </label>
      </div>
      {status === "error" && <p className="text-sm text-error">No se pudo subir la imagen (máx. 5 MB).</p>}
      <input type="hidden" name={name} value={url} />
    </div>
  );
}
