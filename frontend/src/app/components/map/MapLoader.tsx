"use client";

import dynamic from "next/dynamic";

const GraffitiMap = dynamic(() => import("./GraffitiMap"), {
  ssr: false,
  loading: () => <p className="p-4">Loading map...</p>,
});

export default function MapLoader() {
  return <GraffitiMap />;
}
