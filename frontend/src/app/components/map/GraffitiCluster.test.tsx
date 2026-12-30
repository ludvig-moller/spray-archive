import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Map as LeafletMap } from "leaflet";
import { createRef } from "react";
import { MapContainer } from "react-leaflet";
import { describe, expect, it } from "vitest";
import GraffitiCluster from "./GraffitiCluster";

function renderCluster(zoom = 10) {
  const mapRef = createRef<LeafletMap>();
  render(
    <MapContainer
      ref={mapRef}
      center={[0, 0]}
      zoom={zoom}
      maxZoom={19}
      zoomAnimation={false}
    >
      <GraffitiCluster cluster={{ latitude: 59, longitude: 18, count: 5 }} />
    </MapContainer>,
  );
  return mapRef.current!;
}

function clusterButton() {
  return screen.getByRole("button", { name: "5 pieces, zoom in" });
}

describe("GraffitiCluster", () => {
  it("shows how many pieces it holds", () => {
    renderCluster();

    expect(clusterButton()).toHaveTextContent("5");
  });

  it("zooms in on the group on click", async () => {
    const map = renderCluster();

    await userEvent.click(clusterButton());

    expect(map.getZoom()).toBe(12);
    expect(map.getCenter().lat).toBeCloseTo(59, 1);
    expect(map.getCenter().lng).toBeCloseTo(18, 1);
  });

  it.each(["{Enter}", " "])("zooms in with the key '%s'", async (key) => {
    const map = renderCluster();

    clusterButton().focus();
    await userEvent.keyboard(key);

    expect(map.getZoom()).toBe(12);
    expect(map.getContainer()).toHaveFocus();
  });

  it("stops at the closest zoom", async () => {
    const map = renderCluster(18);

    await userEvent.click(clusterButton());

    expect(map.getZoom()).toBe(19);
  });
});
