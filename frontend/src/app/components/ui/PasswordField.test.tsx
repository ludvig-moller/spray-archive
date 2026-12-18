import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import PasswordField from "./PasswordField";

describe("PasswordField", () => {
  it("shows and hides the password without losing it", async () => {
    render(<PasswordField label="Password" name="password" required />);
    const input = screen.getByLabelText("Password (required)");
    await userEvent.type(input, "Correct-horse1");
    expect(input).toHaveAttribute("type", "password");

    await userEvent.click(
      screen.getByRole("button", { name: "Show password" }),
    );
    expect(input).toHaveAttribute("type", "text");
    expect(input).toHaveValue("Correct-horse1");

    await userEvent.click(
      screen.getByRole("button", { name: "Hide password" }),
    );
    expect(input).toHaveAttribute("type", "password");
  });

  it("does not submit the form when the button is clicked", async () => {
    const handleSubmit = vi.fn();
    render(
      <form onSubmit={handleSubmit}>
        <PasswordField label="Password" name="password" />
      </form>,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Show password" }),
    );

    expect(handleSubmit).not.toHaveBeenCalled();
  });
});
