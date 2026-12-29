"use client";

import BaseMap from "./BaseMap";
import GraffitiMarkers from "./GraffitiMarkers";

export default function GraffitiMap() {
  return (
    <BaseMap label="Graffiti map" className="h-full">
      <GraffitiMarkers />
    </BaseMap>
  );
}
