"use client";

import { useEffect, useState } from "react";
import { useMap, useMapEvents } from "react-leaflet";
import { getGraffitiInView, type GraffitiInView } from "@/app/lib/graffiti";
import GraffitiCluster from "./GraffitiCluster";
import GraffitiPin from "./GraffitiPin";

type GraffitiMarkersProps = {
  tag?: string;
};

export default function GraffitiMarkers({ tag }: GraffitiMarkersProps) {
  const map = useMap();
  const [bounds, setBounds] = useState(() => map.getBounds().toBBoxString());
  const [zoom, setZoom] = useState(() => map.getZoom());
  const [graffiti, setGraffiti] = useState<GraffitiInView | null>(null);
  const [status, setStatus] = useState("Loading graffiti...");

  useMapEvents({
    moveend: () => {
      setBounds(map.getBounds().toBBoxString());
      setZoom(map.getZoom());
    },
  });

  useEffect(() => {
    const controller = new AbortController();

    const groupingZoom = zoom < map.getMaxZoom() ? zoom : undefined;

    getGraffitiInView(bounds, tag, groupingZoom, controller.signal)
      .then((result) => {
        setGraffiti(result);
        const { count } = result;
        const noun = count === 1 ? "piece" : "pieces";
        setStatus(`${count || "No"} ${noun} in this area`);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        console.error(error);
        setStatus("Could not load graffiti. Move the map to try again.");
      });

    return () => controller.abort();
  }, [map, bounds, zoom, tag]);

  return (
    <>
      {graffiti?.items.map((item) => (
        <GraffitiPin key={`${item.id}:${item.longitude}`} graffiti={item} />
      ))}
      {graffiti?.clusters.map((cluster) => (
        <GraffitiCluster
          key={`${cluster.latitude}:${cluster.longitude}:${cluster.count}`}
          cluster={cluster}
        />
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
