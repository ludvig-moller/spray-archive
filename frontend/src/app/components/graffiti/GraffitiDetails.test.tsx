import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Graffiti } from "@/app/lib/graffiti";
import GraffitiDetails from "./GraffitiDetails";

vi.mock("./GraffitiLocationMapLoader", async () => ({
  default: (await import("./GraffitiLocationMap")).default,
}));

const graffiti: Graffiti = {
  id: "abc",
  imageUrl: "/uploads/abc.jpg",
  latitude: 59.3293,
  longitude: 18.0686,
  tag: "DYRE",
  description: "Under the bridge.",
  photographedAt: "2026-12-01",
  createdAt: "2026-12-29T16:20:07Z",
  username: "dyre",
};

function valueOf(term: string) {
  return screen.getByText(term, { selector: "dt" }).nextElementSibling;
}

describe("GraffitiDetails", () => {
  it("names the artist in the heading and the photo's alt text", () => {
    render(<GraffitiDetails graffiti={graffiti} />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Graffiti by DYRE" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "Photo of graffiti by DYRE" }),
    ).toHaveAttribute("src", "/uploads/abc.jpg");
  });

  it("shows the details", () => {
    render(<GraffitiDetails graffiti={graffiti} />);

    expect(valueOf("Tag")).toHaveTextContent("DYRE");
    expect(valueOf("Date photographed")).toHaveTextContent("1 December 2026");
    expect(valueOf("Description")).toHaveTextContent("Under the bridge.");
    expect(valueOf("Uploaded")).toHaveTextContent(
      "by dyre on 29 December 2026",
    );
  });

  it("links the tag to the filtered map", () => {
    render(<GraffitiDetails graffiti={{ ...graffiti, tag: "A&B #1" }} />);

    const link = screen.getByRole("link", {
      name: "A&B #1 (show on the map)",
    });
    const url = new URL(link.getAttribute("href")!, "http://localhost");
    expect(url.pathname).toBe("/");
    expect(url.searchParams.get("tag")).toBe("A&B #1");
  });

  it("says when the artist and date are unknown and skips an empty description", () => {
    render(
      <GraffitiDetails
        graffiti={{
          ...graffiti,
          tag: null,
          photographedAt: null,
          description: null,
        }}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Graffiti by unknown artist" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "Photo of graffiti by unknown artist" }),
    ).toBeInTheDocument();
    expect(valueOf("Tag")).toHaveTextContent("Unknown");
    expect(
      screen.queryByRole("link", { name: /show on the map/ }),
    ).not.toBeInTheDocument();
    expect(valueOf("Date photographed")).toHaveTextContent("Unknown");
    expect(screen.queryByText("Description")).not.toBeInTheDocument();
  });

  it("shows the location on a map", () => {
    render(<GraffitiDetails graffiti={graffiti} />);

    expect(
      screen.getByRole("region", { name: "Graffiti location" }),
    ).toBeInTheDocument();
  });
});
