"use client";

import dynamic from "next/dynamic";

const GraffitiLocationMapLoader = dynamic(
  () => import("./GraffitiLocationMap"),
  {
    ssr: false,
    loading: () => <p>Loading map...</p>,
  },
);

export default GraffitiLocationMapLoader;
