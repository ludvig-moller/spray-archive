import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import GraffitiMap from "./GraffitiMap";

describe("GraffitiMap", () => {
  it("has a name for screen readers", () => {
    render(<GraffitiMap />);

    expect(
      screen.getByRole("region", { name: "Graffiti map" }),
    ).toBeInTheDocument();
  });

  it("credits OpenStreetMap", () => {
    render(<GraffitiMap />);

    expect(screen.getByRole("link", { name: "OpenStreetMap" })).toHaveAttribute(
      "href",
      "https://www.openstreetmap.org/copyright",
    );
  });
});
