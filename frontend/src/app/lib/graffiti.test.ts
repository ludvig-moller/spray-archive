import { afterEach, describe, expect, it, vi } from "vitest";
import { getGraffitiInView } from "./graffiti";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("getGraffitiInView", () => {
  it("asks for the bounds and returns the graffiti", async () => {
    const items = [{ id: "1", latitude: 59.3, longitude: 18.1, tag: "DYRE" }];
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ items }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await getGraffitiInView("10,50,20,60");

    const url = new URL(fetchMock.mock.calls[0][0], "http://localhost");
    expect(url.pathname).toBe("/api/graffiti");
    expect(url.searchParams.get("bounds")).toBe("10,50,20,60");
    expect(result).toEqual(items);
  });

  it("throws when the API answers with an error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 500 })),
    );

    await expect(getGraffitiInView("10,50,20,60")).rejects.toThrow("500");
  });

  it("splits the view at the date line and moves the pins to match", async () => {
    const tokyo = { id: "1", latitude: 35.7, longitude: 139.7, tag: null };
    const newYork = { id: "2", latitude: 40.7, longitude: -74, tag: null };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ items: [tokyo] }))
      .mockResolvedValueOnce(Response.json({ items: [newYork] }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await getGraffitiInView("98,-40,344,60");

    const requestedBounds = fetchMock.mock.calls.map(([url]) =>
      new URL(url, "http://localhost").searchParams.get("bounds"),
    );
    expect(requestedBounds).toEqual(["98,-40,180,60", "-180,-40,-16,60"]);
    expect(result).toEqual([tokyo, { ...newYork, longitude: 286 }]);
  });
});
