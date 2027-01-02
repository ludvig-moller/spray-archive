import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getCurrentUser } from "@/app/lib/auth";
import { getLike, setLike, type LikeStatus } from "@/app/lib/likes";
import AuthProvider from "../auth/AuthProvider";
import LikeButton from "./LikeButton";

const push = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/app/lib/auth");
vi.mock("@/app/lib/likes");

function renderButton() {
  render(
    <AuthProvider>
      <LikeButton graffitiId="abc" initialCount={3} />
    </AuthProvider>,
  );
}

async function findEnabledButton() {
  const button = await screen.findByRole("button");
  await waitFor(() => expect(button).toBeEnabled());
  return button;
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getCurrentUser).mockResolvedValue({ id: "1", username: "dyre" });
  vi.mocked(getLike).mockResolvedValue({ liked: false, likeCount: 3 });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("LikeButton", () => {
  it("shows the count but can't be used until the login is checked", () => {
    vi.mocked(getCurrentUser).mockReturnValue(new Promise(() => {}));
    renderButton();

    expect(screen.getByRole("button", { name: /3 likes/ })).toBeDisabled();
    expect(getLike).not.toHaveBeenCalled();
  });

  it("links visitors to the login page", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null);
    renderButton();

    expect(
      await screen.findByRole("link", { name: "3 likes (log in to like)" }),
    ).toHaveAttribute("href", "/login");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(getLike).not.toHaveBeenCalled();
  });

  it("shows that the user already likes the graffiti", async () => {
    vi.mocked(getLike).mockResolvedValue({ liked: true, likeCount: 4 });
    renderButton();

    const button = await findEnabledButton();
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(button).toHaveTextContent("4 likes");
  });

  it("likes, then removes the like, and keeps the focus", async () => {
    vi.mocked(setLike)
      .mockResolvedValueOnce({ liked: true, likeCount: 1 })
      .mockResolvedValueOnce({ liked: false, likeCount: 0 });
    renderButton();
    const button = await findEnabledButton();

    button.focus();
    await userEvent.keyboard("{Enter}");

    await waitFor(() => expect(button).toHaveAttribute("aria-pressed", "true"));
    expect(button).toHaveAccessibleName("1 like (like this graffiti)");
    expect(setLike).toHaveBeenLastCalledWith("abc", true);

    await userEvent.keyboard(" ");

    await waitFor(() =>
      expect(button).toHaveAttribute("aria-pressed", "false"),
    );
    expect(button).toHaveTextContent("0 likes");
    expect(setLike).toHaveBeenLastCalledWith("abc", false);
    expect(button).toHaveFocus();
  });

  it("ignores clicks while a like is being saved", async () => {
    let finish!: (status: LikeStatus) => void;
    vi.mocked(setLike).mockReturnValue(
      new Promise((resolve) => (finish = resolve)),
    );
    renderButton();
    const button = await findEnabledButton();

    await userEvent.dblClick(button);

    expect(setLike).toHaveBeenCalledOnce();
    expect(button).toHaveAttribute("aria-pressed", "false");

    finish({ liked: true, likeCount: 4 });
    await waitFor(() => expect(button).toHaveAttribute("aria-pressed", "true"));
  });

  it("goes to the login page when the login has expired", async () => {
    vi.mocked(setLike).mockResolvedValue(null);
    renderButton();

    await userEvent.click(await findEnabledButton());

    expect(
      await screen.findByRole("link", { name: /log in to like/ }),
    ).toBeInTheDocument();
    expect(push).toHaveBeenCalledWith("/login");
  });

  it("doesn't redirect when the login had expired before any click", async () => {
    vi.mocked(getLike).mockResolvedValue(null);
    renderButton();

    expect(
      await screen.findByRole("link", { name: /log in to like/ }),
    ).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it("can still be used when the like could not be loaded", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(getLike).mockRejectedValue(new Error("offline"));
    vi.mocked(setLike).mockResolvedValue({ liked: true, likeCount: 4 });
    renderButton();

    const button = await findEnabledButton();
    await userEvent.click(button);

    await waitFor(() => expect(button).toHaveAttribute("aria-pressed", "true"));
  });

  it("keeps the old state and shows an error when saving fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(setLike).mockRejectedValue(new Error("offline"));
    renderButton();
    const button = await findEnabledButton();

    await userEvent.click(button);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not save your like. Try again.",
    );
    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(button).toHaveTextContent("3 likes");
  });
});
