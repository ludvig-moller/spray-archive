"use client";

import dynamic from "next/dynamic";

const GraffitiMap = dynamic(() => import("./GraffitiMap"), {
  ssr: false,
  loading: () => <p className="p-4">Loading map...</p>,
});

type MapLoaderProps = {
  tag?: string;
};

export default function MapLoader({ tag }: MapLoaderProps) {
  return <GraffitiMap tag={tag} />;
}
