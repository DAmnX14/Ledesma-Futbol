"use client";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import type { MapPoint } from "./map";

// Marcador propio en dorado y negro (evita depender de las imágenes por defecto de Leaflet).
const pin = L.divIcon({
  className: "",
  html: `<svg width="34" height="44" viewBox="0 0 34 44" xmlns="http://www.w3.org/2000/svg"><path d="M17 43S2 27 2 16a15 15 0 0 1 30 0c0 11-15 27-15 27z" fill="#121212" stroke="#D4A63A" stroke-width="2.5"/><circle cx="17" cy="16" r="6" fill="#D4A63A"/></svg>`,
  iconSize: [34, 44],
  iconAnchor: [17, 43],
  popupAnchor: [0, -38],
});

export default function LeafletMap({ points, zoom }: { points: MapPoint[]; zoom?: number }) {
  const center: [number, number] = points.length
    ? [points.reduce((s, p) => s + p.lat, 0) / points.length, points.reduce((s, p) => s + p.lng, 0) / points.length]
    : [-23.806, -64.789]; // Libertador General San Martín
  return (
    <MapContainer center={center} zoom={zoom ?? (points.length > 1 ? 13 : 15)} scrollWheelZoom={false} className="h-full w-full">
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {points.map((p) => (
        <Marker key={`${p.lat},${p.lng}`} position={[p.lat, p.lng]} icon={pin}>
          <Popup>
            <strong>{p.title}</strong>
            {p.subtitle && <><br />{p.subtitle}</>}
            {p.href && <><br /><a href={p.href}>Ver turnos →</a></>}
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
