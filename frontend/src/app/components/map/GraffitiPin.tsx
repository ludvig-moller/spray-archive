"use client";

import { divIcon, Marker as LeafletMarker } from "leaflet";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { Marker } from "react-leaflet";
import type { GraffitiMarker } from "@/app/lib/graffiti";

const PIN_ICON = divIcon({
  className: "",
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  html: `
    <svg viewBox="0 0 24 24" width="32" height="32" aria-hidden="true">
      <path d="M12 1a8 8 0 0 0-8 8c0 6 8 14 8 14s8-8 8-14a8 8 0 0 0-8-8Z" fill="#ff5f59" stroke="#fff" stroke-width="1.5" />
      <circle cx="12" cy="9" r="3" fill="#fff" />
    </svg>`,
});

type GraffitiPinProps = {
  graffiti: GraffitiMarker;
};

export default function GraffitiPin({ graffiti }: GraffitiPinProps) {
  const router = useRouter();
  const markerRef = useRef<LeafletMarker>(null);
  const label = `Graffiti by ${graffiti.tag ?? "unknown artist"}`;

  useEffect(() => {
    const element = markerRef.current?.getElement();
    element?.setAttribute("role", "link");
    element?.setAttribute("aria-label", label);
  }, [label]);

  const open = () => router.push(`/graffiti/${graffiti.id}`);

  return (
    <Marker
      ref={markerRef}
      position={[graffiti.latitude, graffiti.longitude]}
      icon={PIN_ICON}
      eventHandlers={{
        click: open,
        keydown: (event) => {
          if (event.originalEvent.key === "Enter") open();
        },
      }}
    />
  );
}
