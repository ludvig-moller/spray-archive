"use client";

import "leaflet/dist/leaflet.css";
import type {
  LatLngBoundsExpression,
  LatLngExpression,
  Map as LeafletMap,
} from "leaflet";
import { MapContainer, TileLayer } from "react-leaflet";
import GraffitiMarkers from "./GraffitiMarkers";

const START_CENTER: LatLngExpression = [25, 10];
const START_ZOOM = 3;
const MIN_ZOOM = 3;

const LATITUDE_LIMITS: LatLngBoundsExpression = [
  [-85, -Infinity],
  [85, Infinity],
];

function labelMap(map: LeafletMap | null) {
  const container = map?.getContainer();
  container?.setAttribute("role", "region");
  container?.setAttribute("aria-label", "Graffiti map");
}

export default function GraffitiMap() {
  return (
    <MapContainer
      ref={labelMap}
      center={START_CENTER}
      zoom={START_ZOOM}
      minZoom={MIN_ZOOM}
      maxBounds={LATITUDE_LIMITS}
      maxBoundsViscosity={1}
      worldCopyJump
      className="isolate h-full bg-[#aad3df]! -outline-offset-3!"
    >
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        maxZoom={19}
      />
      <GraffitiMarkers />
    </MapContainer>
  );
}
