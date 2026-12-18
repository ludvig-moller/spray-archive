import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getCurrentUser, logout } from "@/app/lib/auth";
import AuthProvider from "../auth/AuthProvider";
import AuthNav from "./AuthNav";

const push = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  usePathname: () => "/upload",
  useRouter: () => ({ push }),
}));
vi.mock("@/app/lib/auth");

const user = { id: "1", username: "dyre" };

function renderNav() {
  render(
    <AuthProvider>
      <ul>
        <AuthNav />
      </ul>
      <main id="main" tabIndex={-1} />
    </AuthProvider>,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("AuthNav", () => {
  it("shows nothing until it knows who is logged in", () => {
    vi.mocked(getCurrentUser).mockReturnValue(new Promise(() => {}));

    renderNav();

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("shows log in and register when logged out", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null);

    renderNav();

    expect(
      await screen.findByRole("link", { name: "Log in" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Register" })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("shows only the log out button when logged in", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(user);

    renderNav();

    expect(
      await screen.findByRole("button", { name: "Log out" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("goes to the map and shows the links after logging out", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(user);
    vi.mocked(logout).mockResolvedValue();
    renderNav();

    await userEvent.click(
      await screen.findByRole("button", { name: "Log out" }),
    );

    expect(
      await screen.findByRole("link", { name: "Log in" }),
    ).toBeInTheDocument();
    expect(push).toHaveBeenCalledWith("/");
    expect(screen.getByRole("main")).toHaveFocus();
  });

  it("stays logged in and shows an error when logging out fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(getCurrentUser).mockResolvedValue(user);
    vi.mocked(logout).mockRejectedValue(new Error("offline"));
    renderNav();

    await userEvent.click(
      await screen.findByRole("button", { name: "Log out" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not log out",
    );
    expect(screen.getByRole("button", { name: "Log out" })).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });
});
