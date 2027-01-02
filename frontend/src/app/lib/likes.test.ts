import { afterEach, describe, expect, it, vi } from "vitest";
import { getLike, setLike } from "./likes";

function stubFetch(response: Response) {
  const fetchMock = vi.fn().mockResolvedValue(response);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("getLike", () => {
  it("returns the user's like and the count", async () => {
    const status = { liked: true, likeCount: 3 };
    const fetchMock = stubFetch(Response.json(status));

    expect(await getLike("abc")).toEqual(status);
    expect(fetchMock.mock.calls[0][0]).toBe("/api/graffiti/abc/like");
  });

  it("returns null when the user is not logged in", async () => {
    stubFetch(new Response(null, { status: 401 }));

    expect(await getLike("abc")).toBeNull();
  });
});

describe("setLike", () => {
  it.each([
    { liked: true, method: "PUT" },
    { liked: false, method: "DELETE" },
  ])("sends $method when liked is $liked", async ({ liked, method }) => {
    const status = { liked, likeCount: 1 };
    const fetchMock = stubFetch(Response.json(status));

    expect(await setLike("abc", liked)).toEqual(status);
    expect(fetchMock).toHaveBeenCalledWith("/api/graffiti/abc/like", {
      method,
    });
  });

  it("returns null when the user is no longer logged in", async () => {
    stubFetch(new Response(null, { status: 401 }));

    expect(await setLike("abc", true)).toBeNull();
  });

  it("throws when the server fails", async () => {
    stubFetch(new Response(null, { status: 500 }));

    await expect(setLike("abc", true)).rejects.toThrow("500");
  });
});
