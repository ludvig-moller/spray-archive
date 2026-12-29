"use client";

import { Marker } from "react-leaflet";
import BaseMap from "../map/BaseMap";
import { PIN_ICON } from "../map/pinIcon";

const ZOOM = 16;

type GraffitiLocationMapProps = {
  latitude: number;
  longitude: number;
};

export default function GraffitiLocationMap({
  latitude,
  longitude,
}: GraffitiLocationMapProps) {
  return (
    <BaseMap
      label="Graffiti location"
      center={[latitude, longitude]}
      zoom={ZOOM}
      className="h-64 rounded border border-neutral-500"
    >
      <Marker
        position={[latitude, longitude]}
        icon={PIN_ICON}
        interactive={false}
      />
    </BaseMap>
  );
}
