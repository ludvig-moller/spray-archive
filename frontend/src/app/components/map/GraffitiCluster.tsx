"use client";

import { divIcon, type Marker as LeafletMarker } from "leaflet";
import { useEffect, useMemo, useRef } from "react";
import { Marker, useMap } from "react-leaflet";
import type { GraffitiCluster as Cluster } from "@/app/lib/graffiti";

const ZOOM_STEP = 2;

type GraffitiClusterProps = {
  cluster: Cluster;
};

export default function GraffitiCluster({ cluster }: GraffitiClusterProps) {
  const { latitude, longitude, count } = cluster;
  const map = useMap();
  const markerRef = useRef<LeafletMarker>(null);

  const icon = useMemo(
    () =>
      divIcon({
        className:
          "flex! items-center justify-center rounded-full border-2 border-white bg-[#dc312b] text-sm font-bold text-white shadow-md",
        iconSize: [40, 40],
        html: String(count),
      }),
    [count],
  );

  useEffect(() => {
    const element = markerRef.current?.getElement();
    element?.setAttribute("role", "button");
    element?.setAttribute("aria-label", `${count} pieces, zoom in`);
  }, [count]);

  function zoomIn() {
    // The group disappears when the map zooms in, so keep the focus on the map
    map.getContainer().focus();
    map.setView(
      [latitude, longitude],
      Math.min(map.getZoom() + ZOOM_STEP, map.getMaxZoom()),
    );
  }

  return (
    <Marker
      ref={markerRef}
      position={[latitude, longitude]}
      icon={icon}
      eventHandlers={{
        click: zoomIn,
        keydown: ({ originalEvent }) => {
          if (originalEvent.key === "Enter" || originalEvent.key === " ") {
            originalEvent.preventDefault();
            zoomIn();
          }
        },
      }}
    />
  );
}
