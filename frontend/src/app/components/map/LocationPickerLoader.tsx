"use client";

import dynamic from "next/dynamic";

const LocationPickerLoader = dynamic(() => import("./LocationPicker"), {
  ssr: false,
  loading: () => <p>Loading map...</p>,
});

export default LocationPickerLoader;
