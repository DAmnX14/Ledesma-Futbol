"use client";
import dynamic from "next/dynamic";

export interface MapPoint { lat: number; lng: number; title: string; href?: string; subtitle?: string }

// Leaflet usa window: se carga solo en el navegador.
const LeafletMap = dynamic(() => import("./leaflet-map"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-negro-2" />,
});

export function Map({ points, className = "h-64", zoom }: { points: MapPoint[]; className?: string; zoom?: number }) {
  return (
    <div className={`escudo-borde overflow-hidden rounded-xl ${className}`}>
      <LeafletMap points={points} zoom={zoom} />
    </div>
  );
}
