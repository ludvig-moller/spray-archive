import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import NavLink from "./NavLink";

vi.mock("next/navigation", () => ({ usePathname: () => "/upload" }));

describe("NavLink", () => {
  it("marks the link to the current page with aria-current", () => {
    render(<NavLink href="/upload">Upload</NavLink>);

    expect(screen.getByRole("link", { name: "Upload" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("does not mark links to other pages", () => {
    render(<NavLink href="/login">Log in</NavLink>);

    expect(screen.getByRole("link", { name: "Log in" })).not.toHaveAttribute(
      "aria-current",
    );
  });
});
