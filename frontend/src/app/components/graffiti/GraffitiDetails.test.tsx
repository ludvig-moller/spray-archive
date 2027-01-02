import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getCurrentUser } from "@/app/lib/auth";
import type { Graffiti } from "@/app/lib/graffiti";
import AuthProvider from "../auth/AuthProvider";
import GraffitiDetails from "./GraffitiDetails";

vi.mock("@/app/lib/auth");
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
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
  likeCount: 3,
};

const comments = [
  {
    id: "c1",
    content: "Great colours!",
    createdAt: "2026-12-30T10:00:00Z",
    username: "mille",
  },
];

function renderDetails(changes: Partial<Graffiti> = {}) {
  render(
    <AuthProvider>
      <GraffitiDetails
        graffiti={{ ...graffiti, ...changes }}
        comments={comments}
      />
    </AuthProvider>,
  );
}

function valueOf(term: string) {
  return screen.getByText(term, { selector: "dt" }).nextElementSibling;
}

beforeEach(() => {
  vi.mocked(getCurrentUser).mockReturnValue(new Promise(() => {}));
});

describe("GraffitiDetails", () => {
  it("names the artist in the heading and the photo's alt text", () => {
    renderDetails();

    expect(
      screen.getByRole("heading", { level: 1, name: "Graffiti by DYRE" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "Photo of graffiti by DYRE" }),
    ).toHaveAttribute("src", "/uploads/abc.jpg");
  });

  it("shows the details", () => {
    renderDetails();

    expect(valueOf("Tag")).toHaveTextContent("DYRE");
    expect(valueOf("Date photographed")).toHaveTextContent("1 December 2026");
    expect(valueOf("Description")).toHaveTextContent("Under the bridge.");
    expect(valueOf("Uploaded")).toHaveTextContent(
      "by dyre on 29 December 2026",
    );
  });

  it("shows the number of likes", () => {
    renderDetails();

    expect(screen.getByRole("button", { name: /3 likes/ })).toBeInTheDocument();
  });

  it("links to the photo as a download", () => {
    renderDetails();

    const link = screen.getByRole("link", { name: "Download photo" });
    expect(link).toHaveAttribute("href", "/uploads/abc.jpg");
    expect(link).toHaveAttribute("download", "graffiti-by-dyre.jpg");
  });

  it.each([
    ["A/B #1", "graffiti-by-a-b-1.jpg"],
    ["ÅKE!", "graffiti-by-åke.jpg"],
    [null, "graffiti-by-unknown-artist.jpg"],
  ])("names the download for the tag %s", (tag, fileName) => {
    renderDetails({ tag });

    expect(
      screen.getByRole("link", { name: "Download photo" }),
    ).toHaveAttribute("download", fileName);
  });

  it("shows the comments", () => {
    renderDetails();

    expect(screen.getByText("Great colours!")).toBeInTheDocument();
  });

  it("links the tag to the filtered map", () => {
    renderDetails({ tag: "A&B #1" });

    const link = screen.getByRole("link", {
      name: "A&B #1 (show on the map)",
    });
    const url = new URL(link.getAttribute("href")!, "http://localhost");
    expect(url.pathname).toBe("/");
    expect(url.searchParams.get("tag")).toBe("A&B #1");
  });

  it("says when the artist and date are unknown and skips an empty description", () => {
    renderDetails({ tag: null, photographedAt: null, description: null });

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
    renderDetails();

    expect(
      screen.getByRole("region", { name: "Graffiti location" }),
    ).toBeInTheDocument();
  });
});
