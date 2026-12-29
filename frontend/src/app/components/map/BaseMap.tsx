"use client";

import "leaflet/dist/leaflet.css";
import type {
  LatLngBoundsExpression,
  LatLngExpression,
  Map as LeafletMap,
} from "leaflet";
import type { ReactNode } from "react";
import { MapContainer, TileLayer } from "react-leaflet";

const START_CENTER: LatLngExpression = [25, 10];
const START_ZOOM = 3;
const MIN_ZOOM = 3;

const LATITUDE_LIMITS: LatLngBoundsExpression = [
  [-85, -Infinity],
  [85, Infinity],
];

type BaseMapProps = {
  label: string;
  center?: LatLngExpression;
  zoom?: number;
  className?: string;
  children?: ReactNode;
};

export default function BaseMap({
  label,
  center = START_CENTER,
  zoom = START_ZOOM,
  className = "",
  children,
}: BaseMapProps) {
  function labelMap(map: LeafletMap | null) {
    const container = map?.getContainer();
    container?.setAttribute("role", "region");
    container?.setAttribute("aria-label", label);
  }

  return (
    <MapContainer
      ref={labelMap}
      center={center}
      zoom={zoom}
      minZoom={MIN_ZOOM}
      maxBounds={LATITUDE_LIMITS}
      maxBoundsViscosity={1}
      worldCopyJump
      className={`isolate bg-[#aad3df]! -outline-offset-3! ${className}`}
    >
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        maxZoom={19}
      />
      {children}
    </MapContainer>
  );
}
