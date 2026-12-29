import { divIcon } from "leaflet";

export const PIN_ICON = divIcon({
  className: "",
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  html: `
    <svg viewBox="0 0 24 24" width="32" height="32" aria-hidden="true">
      <path d="M12 1a8 8 0 0 0-8 8c0 6 8 14 8 14s8-8 8-14a8 8 0 0 0-8-8Z" fill="#ff5f59" stroke="#fff" stroke-width="1.5" />
      <circle cx="12" cy="9" r="3" fill="#fff" />
    </svg>`,
});
