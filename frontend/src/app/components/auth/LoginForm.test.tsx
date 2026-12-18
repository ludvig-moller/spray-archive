import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getCurrentUser, login } from "@/app/lib/auth";
import AuthProvider from "./AuthProvider";
import GuestOnly from "./GuestOnly";
import LoginForm from "./LoginForm";

const router = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/app/lib/auth");

const user = { id: "1", username: "dyre" };

function renderForm() {
  render(
    <AuthProvider>
      <main id="main" tabIndex={-1}>
        <GuestOnly>
          <LoginForm />
        </GuestOnly>
      </main>
    </AuthProvider>,
  );
}

function getUsername() {
  return screen.getByRole("textbox", { name: "Username or email (required)" });
}

function getPassword() {
  return screen.getByLabelText("Password (required)");
}

async function fillInAndSubmit() {
  await userEvent.type(getUsername(), " dyre ");
  await userEvent.type(getPassword(), "Correct-horse1");
  await userEvent.click(screen.getByRole("button", { name: "Log in" }));
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getCurrentUser).mockResolvedValue(null);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("LoginForm", () => {
  it("logs in and goes to the map", async () => {
    vi.mocked(login).mockResolvedValue({ user });
    renderForm();

    await fillInAndSubmit();

    expect(login).toHaveBeenCalledWith({
      usernameOrEmail: "dyre",
      password: "Correct-horse1",
    });
    expect(router.replace).toHaveBeenCalledWith("/");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveFocus();
  });

  it("shows an error and keeps the input when the login is wrong", async () => {
    vi.mocked(login).mockResolvedValue({ errors: { "": ["Wrong password."] } });
    renderForm();

    await fillInAndSubmit();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Wrong password.",
    );
    expect(getUsername()).toHaveValue(" dyre ");
    expect(getPassword()).toHaveValue("Correct-horse1");
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("marks empty fields without calling the API", async () => {
    renderForm();

    await userEvent.click(screen.getByRole("button", { name: "Log in" }));

    expect(getUsername()).toBeInvalid();
    expect(getUsername()).toHaveAccessibleDescription("Fill in this field.");
    expect(getUsername()).toHaveFocus();
    expect(getPassword()).toBeInvalid();
    expect(login).not.toHaveBeenCalled();
  });

  it("shows an error when the server fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(login).mockRejectedValue(new Error("offline"));
    renderForm();

    await fillInAndSubmit();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Something went wrong",
    );
  });

  it("does not send the form twice", async () => {
    vi.mocked(login).mockReturnValue(new Promise(() => {}));
    renderForm();

    await fillInAndSubmit();
    await userEvent.click(
      screen.getByRole("button", { name: "Logging in..." }),
    );

    expect(login).toHaveBeenCalledTimes(1);
  });
});

describe("GuestOnly", () => {
  it("sends a user who is already logged in to the map", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(user);

    renderForm();

    await vi.waitFor(() => expect(router.replace).toHaveBeenCalledWith("/"));
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
