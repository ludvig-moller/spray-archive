"use client";

import type { LatLng, Map as LeafletMap } from "leaflet";
import { useEffect, useId, useState } from "react";
import { Marker, useMap, useMapEvents } from "react-leaflet";
import BaseMap from "./BaseMap";
import { PIN_ICON } from "./pinIcon";

type MapEventsProps = {
  onReady: (map: LeafletMap) => void;
  onPlace: (position: LatLng) => void;
};

function MapEvents({ onReady, onPlace }: MapEventsProps) {
  const map = useMap();

  useEffect(() => onReady(map), [map, onReady]);
  useMapEvents({
    click: (event) => onPlace(event.latlng),
    keydown: ({ originalEvent }) => {
      if (
        originalEvent.key === "Enter" &&
        originalEvent.target === map.getContainer()
      ) {
        onPlace(map.getCenter());
      }
    },
  });

  return null;
}

type LocationPickerProps = {
  errors?: string[];
};

export default function LocationPicker({ errors = [] }: LocationPickerProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const hasErrors = errors.length > 0;

  const [map, setMap] = useState<LeafletMap | null>(null);
  const [pin, setPin] = useState<LatLng | null>(null);
  const location = pin?.wrap();

  useEffect(() => {
    const container = map?.getContainer();
    if (!container) return;

    container.setAttribute("aria-invalid", String(hasErrors));
    container.setAttribute(
      "aria-describedby",
      hasErrors ? `${hintId} ${errorId}` : hintId,
    );
  }, [map, hasErrors, hintId, errorId]);

  return (
    <fieldset>
      <legend className="font-medium">Location (required)</legend>
      <p id={hintId} className="text-sm text-neutral-600">
        Click the map where the graffiti is. With a keyboard: arrow keys move
        the map, + and - zoom, Enter places the pin at the centre.
      </p>

      <BaseMap
        label="Choose location"
        className={`mt-1 h-80 rounded border ${hasErrors ? "border-red-700" : "border-neutral-500"}`}
      >
        <MapEvents onReady={setMap} onPlace={setPin} />
        {pin && <Marker position={pin} icon={PIN_ICON} interactive={false} />}
      </BaseMap>

      <p role="status" className="mt-2">
        {location
          ? `Pin placed at ${location.lat.toFixed(5)}, ${location.lng.toFixed(5)}`
          : "No location chosen yet."}
      </p>

      {hasErrors && (
        <ul id={errorId} className="mt-1 text-sm text-red-700">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      )}

      <input type="hidden" name="latitude" value={location?.lat ?? ""} />
      <input type="hidden" name="longitude" value={location?.lng ?? ""} />
    </fieldset>
  );
}
