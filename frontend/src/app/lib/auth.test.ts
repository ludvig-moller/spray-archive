import { afterEach, describe, expect, it, vi } from "vitest";
import { getCurrentUser, login, logout, register } from "./auth";

const user = { id: "1", username: "dyre" };

function stubFetch(response: Response) {
  const fetchMock = vi.fn().mockResolvedValue(response);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("getCurrentUser", () => {
  it("returns the logged in user", async () => {
    stubFetch(Response.json(user));

    expect(await getCurrentUser()).toEqual(user);
  });

  it("returns null when nobody is logged in", async () => {
    stubFetch(new Response(null, { status: 401 }));

    expect(await getCurrentUser()).toBeNull();
  });

  it("throws when the server fails", async () => {
    stubFetch(new Response(null, { status: 500 }));

    await expect(getCurrentUser()).rejects.toThrow("500");
  });
});

describe("login", () => {
  const details = { usernameOrEmail: "dyre", password: "Correct-horse1" };

  it("sends the details as JSON and returns the user", async () => {
    const fetchMock = stubFetch(Response.json(user));

    const result = await login(details);

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/auth/login");
    expect(options.method).toBe("POST");
    expect(options.headers).toEqual({ "Content-Type": "application/json" });
    expect(JSON.parse(options.body)).toEqual(details);
    expect(result).toEqual({ user });
  });

  it("returns the message for the whole form when the login is wrong", async () => {
    stubFetch(Response.json({ detail: "Wrong password." }, { status: 401 }));

    expect(await login(details)).toEqual({
      errors: { "": ["Wrong password."] },
    });
  });

  it("throws when the server fails", async () => {
    stubFetch(new Response(null, { status: 500 }));

    await expect(login(details)).rejects.toThrow("500");
  });
});

describe("register", () => {
  it("returns the errors for each field", async () => {
    const errors = { username: ["Username 'dyre' is already taken."] };
    const fetchMock = stubFetch(Response.json({ errors }, { status: 400 }));

    const result = await register({
      username: "dyre",
      email: "dyre@test.com",
      password: "Correct-horse1",
    });

    expect(fetchMock.mock.calls[0][0]).toBe("/api/auth/register");
    expect(result).toEqual({ errors });
  });
});

describe("logout", () => {
  it("accepts the empty answer from the API", async () => {
    const fetchMock = stubFetch(new Response(null, { status: 204 }));

    await logout();

    expect(fetchMock).toHaveBeenCalledWith("/api/auth/logout", {
      method: "POST",
    });
  });

  it("throws when the server fails", async () => {
    stubFetch(new Response(null, { status: 500 }));

    await expect(logout()).rejects.toThrow("500");
  });
});
