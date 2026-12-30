import { act, render, screen, waitFor } from "@testing-library/react";
import type { Map as LeafletMap } from "leaflet";
import { createRef } from "react";
import { MapContainer } from "react-leaflet";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getGraffitiInView } from "@/app/lib/graffiti";
import GraffitiMarkers from "./GraffitiMarkers";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/app/lib/graffiti", () => ({ getGraffitiInView: vi.fn() }));

const getGraffitiMock = vi.mocked(getGraffitiInView);

function renderMarkers(tag?: string) {
  const mapRef = createRef<LeafletMap>();
  render(
    <MapContainer ref={mapRef} center={[59.3, 18.1]} zoom={10}>
      <GraffitiMarkers tag={tag} />
    </MapContainer>,
  );
  return mapRef;
}

describe("GraffitiMarkers", () => {
  beforeEach(() => {
    getGraffitiMock.mockReset();
  });

  it("shows a pin for each graffiti and how many there are", async () => {
    getGraffitiMock.mockResolvedValue([
      { id: "1", latitude: 59.3, longitude: 18.1, tag: "DYRE" },
      { id: "2", latitude: 59.4, longitude: 18.2, tag: null },
    ]);

    renderMarkers();

    expect(
      await screen.findByRole("link", { name: "Graffiti by DYRE" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Graffiti by unknown artist" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "2 pieces in this area",
    );
  });

  it("asks for the chosen tag", async () => {
    getGraffitiMock.mockResolvedValue([
      { id: "1", latitude: 59.3, longitude: 18.1, tag: "DYRE" },
    ]);

    renderMarkers("DYRE");

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "1 piece in this area",
      ),
    );
    expect(getGraffitiMock.mock.calls[0][1]).toBe("DYRE");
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
    getGraffitiMock.mockResolvedValue([]);
    const mapRef = renderMarkers();
    const [firstBounds, , firstSignal] = getGraffitiMock.mock.calls[0];

    act(() => {
      mapRef.current?.setView([40.7, -74], 10, { animate: false });
    });

    await waitFor(() => expect(getGraffitiMock).toHaveBeenCalledTimes(2));
    expect(getGraffitiMock.mock.calls[1][0]).not.toBe(firstBounds);
    expect(firstSignal?.aborted).toBe(true);
  });
});
