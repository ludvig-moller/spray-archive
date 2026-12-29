import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import LocationPicker from "./LocationPicker";

function hiddenValue(name: string) {
  return document.querySelector<HTMLInputElement>(`input[name="${name}"]`)
    ?.value;
}

describe("LocationPicker", () => {
  it("starts without a location", () => {
    render(<LocationPicker />);

    expect(screen.getByRole("status")).toHaveTextContent(
      "No location chosen yet.",
    );
    expect(hiddenValue("latitude")).toBe("");
    expect(hiddenValue("longitude")).toBe("");
  });

  it("places the pin at the map centre with Enter", async () => {
    render(<LocationPicker />);

    screen.getByRole("region", { name: "Choose location" }).focus();
    await userEvent.keyboard("{Enter}");

    expect(screen.getByRole("status")).toHaveTextContent(
      "Pin placed at 25.00000, 10.00000",
    );
    expect(hiddenValue("latitude")).toBe("25");
    expect(hiddenValue("longitude")).toBe("10");
  });

  it("places the pin where the map is clicked", () => {
    render(<LocationPicker />);

    fireEvent.click(screen.getByRole("region", { name: "Choose location" }));

    expect(screen.getByRole("status")).toHaveTextContent(/^Pin placed at/);
    expect(hiddenValue("latitude")).not.toBe("");
  });

  it("ignores Enter on the zoom buttons", async () => {
    render(<LocationPicker />);

    screen.getByRole("button", { name: "Zoom in" }).focus();
    await userEvent.keyboard("{Enter}");

    expect(screen.getByRole("status")).toHaveTextContent(
      "No location chosen yet.",
    );
  });

  it("describes the keys to keyboard users", () => {
    render(<LocationPicker />);

    expect(
      screen.getByRole("region", { name: "Choose location" }),
    ).toHaveAccessibleDescription(/Enter places the pin at the centre/);
  });

  it("marks the map as invalid and describes the error", () => {
    render(<LocationPicker errors={["Place a pin on the map."]} />);

    const map = screen.getByRole("region", { name: "Choose location" });
    expect(map).toHaveAttribute("aria-invalid", "true");
    expect(map).toHaveAccessibleDescription(/Place a pin on the map\.$/);
  });
});
