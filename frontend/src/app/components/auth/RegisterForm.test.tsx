import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getCurrentUser, register } from "@/app/lib/auth";
import AuthProvider from "./AuthProvider";
import GuestOnly from "./GuestOnly";
import RegisterForm from "./RegisterForm";

const router = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/app/lib/auth");

function renderForm() {
  render(
    <AuthProvider>
      <GuestOnly>
        <RegisterForm />
      </GuestOnly>
    </AuthProvider>,
  );
}

async function fillInAndSubmit() {
  await userEvent.type(screen.getByLabelText("Username (required)"), "dyre ");
  await userEvent.type(
    screen.getByLabelText("Email (required)"),
    "dyre@test.com",
  );
  await userEvent.type(
    screen.getByLabelText("Password (required)"),
    "Correct-horse1",
  );
  await userEvent.click(screen.getByRole("button", { name: "Create account" }));
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getCurrentUser).mockResolvedValue(null);
});

describe("RegisterForm", () => {
  it("creates the account and goes to the map", async () => {
    vi.mocked(register).mockResolvedValue({
      user: { id: "1", username: "dyre" },
    });
    renderForm();

    await fillInAndSubmit();

    expect(register).toHaveBeenCalledWith({
      username: "dyre",
      email: "dyre@test.com",
      password: "Correct-horse1",
    });
    expect(router.replace).toHaveBeenCalledWith("/");
  });

  it("shows an API error next to its field and moves focus there", async () => {
    vi.mocked(register).mockResolvedValue({
      errors: { email: ["Email is already taken."] },
    });
    renderForm();

    await fillInAndSubmit();

    const email = screen.getByLabelText("Email (required)");
    expect(email).toBeInvalid();
    expect(email).toHaveAccessibleDescription("Email is already taken.");
    expect(email).toHaveFocus();
    expect(screen.getByLabelText("Username (required)")).toBeValid();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("shows every password error together with the hint", async () => {
    vi.mocked(register).mockResolvedValue({
      errors: { password: ["Too short.", "Needs a digit."] },
    });
    renderForm();

    await fillInAndSubmit();

    expect(screen.getByText("Too short.")).toBeInTheDocument();
    expect(screen.getByText("Needs a digit.")).toBeInTheDocument();
    expect(
      screen.getByLabelText("Password (required)"),
    ).toHaveAccessibleDescription(/At least 10 characters.*Too short/);
  });
});
