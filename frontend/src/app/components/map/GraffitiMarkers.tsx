"use client";

import { useEffect, useState } from "react";
import { useMap, useMapEvents } from "react-leaflet";
import { getGraffitiInView, type GraffitiMarker } from "@/app/lib/graffiti";
import GraffitiPin from "./GraffitiPin";

type GraffitiMarkersProps = {
  tag?: string;
};

export default function GraffitiMarkers({ tag }: GraffitiMarkersProps) {
  const map = useMap();
  const [bounds, setBounds] = useState(() => map.getBounds().toBBoxString());
  const [graffiti, setGraffiti] = useState<GraffitiMarker[]>([]);
  const [status, setStatus] = useState("Loading graffiti...");

  useMapEvents({
    moveend: () => setBounds(map.getBounds().toBBoxString()),
  });

  useEffect(() => {
    const controller = new AbortController();

    getGraffitiInView(bounds, tag, controller.signal)
      .then((items) => {
        setGraffiti(items);
        const count = new Set(items.map((item) => item.id)).size;
        const noun = count === 1 ? "piece" : "pieces";
        setStatus(`${count || "No"} ${noun} in this area`);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        console.error(error);
        setStatus("Could not load graffiti. Move the map to try again.");
      });

    return () => controller.abort();
  }, [bounds, tag]);

  return (
    <>
      {graffiti.map((item) => (
        <GraffitiPin key={`${item.id}:${item.longitude}`} graffiti={item} />
      ))}
      <p
        role="status"
        className="pointer-events-none absolute bottom-6 left-3 z-1000 rounded bg-white px-3 py-1 text-sm shadow"
      >
        {status}
      </p>
    </>
  );
}
