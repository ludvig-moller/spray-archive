import { afterEach, describe, expect, it, vi } from "vitest";
import { createComment, deleteComment, getComments } from "./comments";

const comment = {
  id: "c1",
  content: "Great colours!",
  createdAt: "2027-01-02T12:00:00Z",
  username: "dyre",
};

function stubFetch(response: Response) {
  const fetchMock = vi.fn().mockResolvedValue(response);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("getComments", () => {
  it("asks the backend at API_URL for the comments", async () => {
    vi.stubEnv("API_URL", "http://backend:8080");
    const fetchMock = stubFetch(Response.json([comment]));

    expect(await getComments("abc")).toEqual([comment]);
    expect(fetchMock.mock.calls[0][0]).toBe(
      "http://backend:8080/api/graffiti/abc/comments",
    );
  });

  it("returns no comments when the graffiti doesn't exist", async () => {
    stubFetch(new Response(null, { status: 404 }));

    expect(await getComments("abc")).toEqual([]);
  });

  it("throws when the server fails", async () => {
    stubFetch(new Response(null, { status: 500 }));

    await expect(getComments("abc")).rejects.toThrow("500");
  });
});

describe("createComment", () => {
  it("sends the text and returns the comment", async () => {
    const fetchMock = stubFetch(Response.json(comment, { status: 201 }));

    expect(await createComment("abc", "Great colours!")).toEqual({ comment });

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/graffiti/abc/comments");
    expect(options.method).toBe("POST");
    expect(JSON.parse(options.body)).toEqual({ content: "Great colours!" });
  });

  it("returns the errors for each field", async () => {
    const errors = { content: ["Too long."] };
    stubFetch(Response.json({ errors }, { status: 400 }));

    expect(await createComment("abc", "x")).toEqual({ errors });
  });

  it("says so when the user is no longer logged in", async () => {
    stubFetch(new Response(null, { status: 401 }));

    expect(await createComment("abc", "x")).toEqual({
      errors: { "": ["You have been logged out. Log in again."] },
    });
  });

  it("throws when the server fails", async () => {
    stubFetch(new Response(null, { status: 500 }));

    await expect(createComment("abc", "x")).rejects.toThrow("500");
  });
});

describe("deleteComment", () => {
  it.each([
    { status: 204, result: "deleted" },
    { status: 404, result: "deleted" },
    { status: 401, result: "loggedOut" },
  ])("returns $result for status $status", async ({ status, result }) => {
    const fetchMock = stubFetch(new Response(null, { status }));

    expect(await deleteComment("abc", "c1")).toBe(result);
    expect(fetchMock).toHaveBeenCalledWith("/api/graffiti/abc/comments/c1", {
      method: "DELETE",
    });
  });

  it("throws when the comment belongs to someone else", async () => {
    stubFetch(new Response(null, { status: 403 }));

    await expect(deleteComment("abc", "c1")).rejects.toThrow("403");
  });
});
