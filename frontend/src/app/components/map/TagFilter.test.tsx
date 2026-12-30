import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import TagFilter from "./TagFilter";

function tagField() {
  return screen.getByRole("textbox", { name: "Filter by tag" });
}

describe("TagFilter", () => {
  it("sends the tag to the map page", async () => {
    render(<TagFilter />);

    await userEvent.type(tagField(), "dyre");

    const form = screen.getByRole("search");
    expect(form).toHaveAttribute("action", "/");
    expect(form).toHaveFormValues({ tag: "dyre" });
    expect(screen.getByRole("button", { name: "Filter" })).toHaveAttribute(
      "type",
      "submit",
    );
  });

  it("shows the current tag and a link that clears it", () => {
    render(<TagFilter tag="DYRE" />);

    expect(tagField()).toHaveValue("DYRE");
    expect(screen.getByRole("link", { name: "Clear filter" })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("has nothing to clear without a filter", () => {
    render(<TagFilter />);

    expect(tagField()).toHaveValue("");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("follows the tag in the URL even after the user has typed", async () => {
    const { rerender } = render(<TagFilter tag="DYRE" />);
    await userEvent.type(tagField(), "123");

    rerender(<TagFilter tag="OTHER" />);
    expect(tagField()).toHaveValue("OTHER");

    rerender(<TagFilter />);
    expect(tagField()).toHaveValue("");
  });

  it("moves focus to the field when the filter is cleared", async () => {
    render(<TagFilter tag="DYRE" />);
    const link = screen.getByRole("link", { name: "Clear filter" });
    link.addEventListener("click", (event) => event.preventDefault());

    await userEvent.click(link);

    expect(tagField()).toHaveFocus();
  });
});
