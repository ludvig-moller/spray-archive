import { afterEach, describe, expect, it, vi } from "vitest";
import { createGraffiti, getGraffitiById, getGraffitiInView } from "./graffiti";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("getGraffitiInView", () => {
  it("asks for the bounds and returns the graffiti", async () => {
    const items = [{ id: "1", latitude: 59.3, longitude: 18.1, tag: "DYRE" }];
    const clusters = [{ latitude: 55, longitude: 12, count: 3 }];
    const fetchMock = vi
      .fn()
      .mockResolvedValue(Response.json({ items, clusters }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await getGraffitiInView("10,50,20,60");

    const url = new URL(fetchMock.mock.calls[0][0], "http://localhost");
    expect(url.pathname).toBe("/api/graffiti");
    expect(url.searchParams.get("bounds")).toBe("10,50,20,60");
    expect(url.searchParams.has("tag")).toBe(false);
    expect(url.searchParams.has("zoom")).toBe(false);
    expect(result).toEqual({ items, clusters, count: 4 });
  });

  it("sends the tag and zoom with every request, escaped", async () => {
    const fetchMock = vi
      .fn()
      .mockImplementation(async () =>
        Response.json({ items: [], clusters: [] }),
      );
    vi.stubGlobal("fetch", fetchMock);

    await getGraffitiInView("98,-40,344,60", "A&B #1", 3);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    for (const [url] of fetchMock.mock.calls) {
      const { searchParams } = new URL(url, "http://localhost");
      expect(searchParams.get("tag")).toBe("A&B #1");
      expect(searchParams.get("zoom")).toBe("3");
    }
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
    const newYork = { latitude: 40.7, longitude: -74, count: 2 };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ items: [tokyo], clusters: [] }))
      .mockResolvedValueOnce(Response.json({ items: [], clusters: [newYork] }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await getGraffitiInView("98,-40,344,60");

    const requestedBounds = fetchMock.mock.calls.map(([url]) =>
      new URL(url, "http://localhost").searchParams.get("bounds"),
    );
    expect(requestedBounds).toEqual(["98,-40,180,60", "-180,-40,-16,60"]);
    expect(result).toEqual({
      items: [tokyo],
      clusters: [{ ...newYork, longitude: 286 }],
      count: 3,
    });
  });

  it("counts each piece once when the world is shown more than once", async () => {
    const tokyo = { id: "1", latitude: 35.7, longitude: 139.7, tag: null };
    const paris = { latitude: 48.9, longitude: 2.4, count: 2 };
    const fetchMock = vi
      .fn()
      .mockResolvedValue(Response.json({ items: [tokyo], clusters: [paris] }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await getGraffitiInView("-230,-40,250,60");

    expect(fetchMock).toHaveBeenCalledOnce();
    expect(result.items.map((item) => item.longitude)).toEqual([
      139.7 - 360,
      139.7,
    ]);
    expect(result.clusters).toEqual([paris]);
    expect(result.count).toBe(3);
  });
});

describe("createGraffiti", () => {
  function stubFetch(response: Response) {
    const fetchMock = vi.fn().mockResolvedValue(response);
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  }

  it("posts the form data and returns the new graffiti", async () => {
    const graffiti = { id: "abc", tag: "DYRE" };
    const fetchMock = stubFetch(Response.json(graffiti, { status: 201 }));
    const data = new FormData();
    data.set("tag", "dyre");

    const result = await createGraffiti(data);

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/graffiti");
    expect(options.method).toBe("POST");
    expect(options.body).toBe(data);
    expect(options.headers).toBeUndefined();
    expect(result).toEqual({ graffiti });
  });

  it("returns the errors for each field", async () => {
    const errors = { photographedAt: ["The date can't be in the future."] };
    stubFetch(Response.json({ errors }, { status: 400 }));

    expect(await createGraffiti(new FormData())).toEqual({ errors });
  });

  it("says so when the user is no longer logged in", async () => {
    stubFetch(new Response(null, { status: 401 }));

    expect(await createGraffiti(new FormData())).toEqual({
      errors: { "": ["You have been logged out. Log in again."] },
    });
  });

  it("puts nginx's too-large answer on the photo field", async () => {
    stubFetch(new Response("<html>413</html>", { status: 413 }));

    expect(await createGraffiti(new FormData())).toEqual({
      errors: { photo: ["The photo can't be larger than 10 MB."] },
    });
  });

  it("throws when the server fails", async () => {
    stubFetch(new Response(null, { status: 500 }));

    await expect(createGraffiti(new FormData())).rejects.toThrow("500");
  });
});

describe("getGraffitiById", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("asks the backend at API_URL for the graffiti", async () => {
    vi.stubEnv("API_URL", "http://backend:8080");
    const graffiti = { id: "abc", tag: "DYRE" };
    const fetchMock = vi.fn().mockResolvedValue(Response.json(graffiti));
    vi.stubGlobal("fetch", fetchMock);

    const result = await getGraffitiById("abc");

    expect(fetchMock.mock.calls[0][0]).toBe(
      "http://backend:8080/api/graffiti/abc",
    );
    expect(result).toEqual(graffiti);
  });

  it("falls back to the published dev port without API_URL", async () => {
    vi.stubEnv("API_URL", undefined);
    const fetchMock = vi.fn().mockResolvedValue(Response.json({}));
    vi.stubGlobal("fetch", fetchMock);

    await getGraffitiById("abc");

    expect(fetchMock.mock.calls[0][0]).toBe(
      "http://localhost:8080/api/graffiti/abc",
    );
  });

  it("escapes the id so it stays one path segment", async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({}));
    vi.stubGlobal("fetch", fetchMock);

    await getGraffitiById("../auth/me");

    expect(fetchMock.mock.calls[0][0]).toMatch(
      /\/api\/graffiti\/..%2Fauth%2Fme$/,
    );
  });

  it("returns null when the graffiti doesn't exist", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 404 })),
    );

    expect(await getGraffitiById("abc")).toBeNull();
  });

  it("throws when the server fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 500 })),
    );

    await expect(getGraffitiById("abc")).rejects.toThrow("500");
  });
});
