import { act, render, screen, waitFor } from "@testing-library/react";
import type { Map as LeafletMap } from "leaflet";
import { createRef } from "react";
import { MapContainer, type MapContainerProps } from "react-leaflet";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getGraffitiInView } from "@/app/lib/graffiti";
import GraffitiMarkers from "./GraffitiMarkers";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/app/lib/graffiti", () => ({ getGraffitiInView: vi.fn() }));

const getGraffitiMock = vi.mocked(getGraffitiInView);
const NOTHING = { items: [], clusters: [], count: 0 };

function renderMarkers(tag?: string, mapOptions?: MapContainerProps) {
  const mapRef = createRef<LeafletMap>();
  render(
    <MapContainer ref={mapRef} center={[59.3, 18.1]} zoom={10} {...mapOptions}>
      <GraffitiMarkers tag={tag} />
    </MapContainer>,
  );
  return mapRef;
}

describe("GraffitiMarkers", () => {
  beforeEach(() => {
    getGraffitiMock.mockReset();
  });

  it("shows pins, groups and how many pieces there are", async () => {
    getGraffitiMock.mockResolvedValue({
      items: [
        { id: "1", latitude: 59.3, longitude: 18.1, tag: "DYRE" },
        { id: "2", latitude: 59.4, longitude: 18.2, tag: null },
      ],
      clusters: [{ latitude: 59.2, longitude: 18, count: 3 }],
      count: 5,
    });

    renderMarkers();

    expect(
      await screen.findByRole("link", { name: "Graffiti by DYRE" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Graffiti by unknown artist" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "3 pieces, zoom in" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "5 pieces in this area",
    );
  });

  it("asks for the chosen tag", async () => {
    getGraffitiMock.mockResolvedValue({
      items: [{ id: "1", latitude: 59.3, longitude: 18.1, tag: "DYRE" }],
      clusters: [],
      count: 1,
    });

    renderMarkers("DYRE");

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "1 piece in this area",
      ),
    );
    expect(getGraffitiMock.mock.calls[0][1]).toBe("DYRE");
  });

  it("asks for groups, except at the closest zoom", async () => {
    getGraffitiMock.mockResolvedValue(NOTHING);
    const mapRef = renderMarkers(undefined, { maxZoom: 11 });
    expect(getGraffitiMock.mock.lastCall?.[2]).toBe(10);

    act(() => {
      mapRef.current?.setView([59.3, 18.1], 11, { animate: false });
    });

    await waitFor(() => expect(getGraffitiMock).toHaveBeenCalledTimes(2));
    expect(getGraffitiMock.mock.lastCall?.[2]).toBeUndefined();
  });

  it("tells the user when the graffiti could not be loaded", async () => {
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    getGraffitiMock.mockRejectedValue(new Error("No connection"));

    renderMarkers();

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Could not load graffiti",
      ),
    );
  });

  it("cancels the old request and loads again when the map moves", async () => {
    getGraffitiMock.mockResolvedValue(NOTHING);
    const mapRef = renderMarkers();
    const [firstBounds, , , firstSignal] = getGraffitiMock.mock.calls[0];

    act(() => {
      mapRef.current?.setView([40.7, -74], 10, { animate: false });
    });

    await waitFor(() => expect(getGraffitiMock).toHaveBeenCalledTimes(2));
    expect(getGraffitiMock.mock.calls[1][0]).not.toBe(firstBounds);
    expect(firstSignal?.aborted).toBe(true);
  });
});
