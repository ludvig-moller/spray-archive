import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import AuthProvider, { useAuth } from "./AuthProvider";

function TestUser() {
  const { user, setUser } = useAuth();

  return (
    <>
      <p>{user === undefined ? "checking" : (user?.username ?? "nobody")}</p>
      <button onClick={() => setUser({ id: "2", username: "newer" })}>
        Log in
      </button>
    </>
  );
}

function renderProvider() {
  render(
    <AuthProvider>
      <TestUser />
    </AuthProvider>,
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("AuthProvider", () => {
  it("loads the logged in user", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(Response.json({ id: "1", username: "dyre" })),
    );

    renderProvider();

    expect(screen.getByText("checking")).toBeInTheDocument();
    expect(await screen.findByText("dyre")).toBeInTheDocument();
  });

  it("counts the user as logged out when the check fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));

    renderProvider();

    expect(await screen.findByText("nobody")).toBeInTheDocument();
  });

  it("keeps a login that finished before the first check", async () => {
    const { promise, resolve } = Promise.withResolvers<Response>();
    vi.stubGlobal("fetch", vi.fn().mockReturnValue(promise));
    renderProvider();

    await userEvent.click(screen.getByRole("button", { name: "Log in" }));
    await act(async () => resolve(new Response(null, { status: 401 })));

    expect(screen.getByText("newer")).toBeInTheDocument();
  });
});
