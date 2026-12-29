import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getCurrentUser } from "@/app/lib/auth";
import AuthProvider from "./AuthProvider";
import LoggedInOnly from "./LoggedInOnly";

vi.mock("@/app/lib/auth");

function renderPage() {
  render(
    <AuthProvider>
      <LoggedInOnly action="upload graffiti">
        <p>Secret form</p>
      </LoggedInOnly>
    </AuthProvider>,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe("LoggedInOnly", () => {
  it("shows the content to a logged in user", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({ id: "1", username: "dyre" });
    renderPage();

    expect(await screen.findByText("Secret form")).toBeInTheDocument();
  });

  it("asks a visitor to log in or register instead", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null);
    renderPage();

    expect(
      await screen.findByText(/You need to be logged in to upload graffiti/),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login",
    );
    expect(
      screen.getByRole("link", { name: "create an account" }),
    ).toHaveAttribute("href", "/register");
    expect(screen.queryByText("Secret form")).not.toBeInTheDocument();
  });
});
