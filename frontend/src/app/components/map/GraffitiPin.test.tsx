import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MapContainer } from "react-leaflet";
import { beforeEach, describe, expect, it, vi } from "vitest";
import GraffitiPin from "./GraffitiPin";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

function renderPin(tag: string | null) {
  render(
    <MapContainer center={[59.3, 18.1]} zoom={10}>
      <GraffitiPin
        graffiti={{ id: "abc", latitude: 59.3, longitude: 18.1, tag }}
      />
    </MapContainer>,
  );
}

describe("GraffitiPin", () => {
  beforeEach(() => {
    push.mockClear();
  });

  it("is a link named after the artist", () => {
    renderPin("DYRE");

    expect(
      screen.getByRole("link", { name: "Graffiti by DYRE" }),
    ).toBeInTheDocument();
  });

  it("says when the artist is unknown", () => {
    renderPin(null);

    expect(
      screen.getByRole("link", { name: "Graffiti by unknown artist" }),
    ).toBeInTheDocument();
  });

  it("opens the graffiti page on click", async () => {
    renderPin("DYRE");

    await userEvent.click(screen.getByRole("link", { name: /DYRE/ }));

    expect(push).toHaveBeenCalledExactlyOnceWith("/graffiti/abc");
  });

  it("opens the graffiti page with Enter", async () => {
    renderPin("DYRE");

    screen.getByRole("link", { name: /DYRE/ }).focus();
    await userEvent.keyboard("{Enter}");

    expect(push).toHaveBeenCalledExactlyOnceWith("/graffiti/abc");
  });
});
