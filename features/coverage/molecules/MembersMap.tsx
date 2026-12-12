"use client";

import { useEffect } from "react";
import {
  CircleMarker,
  MapContainer,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";

export type MapPoint = {
  id: string;
  name: string;
  business: string;
  address: string;
  status: string;
  lat: number;
  lng: number;
  highlighted: boolean;
};

function FitBounds({ points }: { points: [number, number][] }) {
  const map = useMap();

  useEffect(() => {
    if (points.length === 0) return;
    if (points.length === 1) {
      map.setView(points[0], 13);
      return;
    }
    map.fitBounds(points, { padding: [40, 40], maxZoom: 14 });
  }, [points, map]);

  return null;
}

export default function MembersMap({
  points,
  focus,
}: {
  points: MapPoint[];
  focus: [number, number][];
}) {
  return (
    <MapContainer
      center={[9.082, 8.6753]} // Nigeria fallback
      zoom={6}
      scrollWheelZoom
      className="h-130 w-full"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitBounds points={focus} />
      {points.map((p) => (
        <CircleMarker
          key={p.id}
          center={[p.lat, p.lng]}
          radius={p.highlighted ? 9 : 6}
          pathOptions={{
            color: p.highlighted ? "#047857" : "#64748b",
            fillColor: p.highlighted ? "#10b981" : "#94a3b8",
            fillOpacity: 0.85,
            weight: 2,
          }}
        >
          <Popup>
            <div className="text-xs">
              <b className="block text-sm">{p.name}</b>
              <span className="block">{p.business}</span>
              <span className="block text-slate-500">{p.address}</span>
              <span className="mt-1 block capitalize">{p.status}</span>
            </div>
          </Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}