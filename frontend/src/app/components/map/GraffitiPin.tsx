"use client";

import type { Marker as LeafletMarker } from "leaflet";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { Marker } from "react-leaflet";
import type { GraffitiMarker } from "@/app/lib/graffiti";
import { PIN_ICON } from "./pinIcon";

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
