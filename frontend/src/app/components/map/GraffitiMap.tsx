"use client";

import type { LatLngExpression } from "leaflet";
import BaseMap from "./BaseMap";
import GraffitiMarkers from "./GraffitiMarkers";

const START_CENTER: LatLngExpression = [40, 10];

type GraffitiMapProps = {
  tag?: string;
};

export default function GraffitiMap({ tag }: GraffitiMapProps) {
  return (
    <BaseMap
      label="Graffiti map"
      center={START_CENTER}
      className="h-full max-sm:[&_.leaflet-top]:top-16!"
    >
      <GraffitiMarkers key={tag} tag={tag} />
    </BaseMap>
  );
}
