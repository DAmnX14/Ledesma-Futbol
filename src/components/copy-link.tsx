"use client";
import { useState } from "react";
import { IconLink, IconWhatsapp } from "./icons";

/** Copia un enlace (con la URL completa del sitio) o lo comparte por WhatsApp. */
export function CopyLink({ path, text }: { path: string; text: string }) {
  const [copied, setCopied] = useState(false);
  const url = () => `${window.location.origin}${path}`;
  return (
    <div className="grid grid-cols-2 gap-2">
      <button type="button" onClick={async () => { await navigator.clipboard.writeText(url()); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-dorado bg-negro px-3 text-sm font-semibold text-dorado">
        <IconLink size={18} /> {copied ? "¡Copiado!" : "Copiar enlace"}
      </button>
      <button type="button" onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url()}`)}`, "_blank", "noopener")}
        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-whatsapp px-3 text-sm font-bold text-negro">
        <IconWhatsapp size={18} /> Compartir
      </button>
    </div>
  );
}
