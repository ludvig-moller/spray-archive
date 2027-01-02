import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getCurrentUser } from "@/app/lib/auth";
import { createComment, deleteComment, type Comment } from "@/app/lib/comments";
import AuthProvider from "../auth/AuthProvider";
import Comments from "./Comments";

vi.mock("@/app/lib/auth");
vi.mock("@/app/lib/comments", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/app/lib/comments")>()),
  createComment: vi.fn(),
  deleteComment: vi.fn(),
}));

const own: Comment = {
  id: "c2",
  content: "Mine",
  createdAt: "2027-01-02T12:00:00Z",
  username: "dyre",
};
const other: Comment = {
  id: "c1",
  content: "<b>Nice</b>",
  createdAt: "2027-01-01T12:00:00Z",
  username: "mille",
};

function renderComments(initialComments = [own, other]) {
  render(
    <AuthProvider>
      <Comments graffitiId="abc" initialComments={initialComments} />
    </AuthProvider>,
  );
}

function heading(count: number) {
  return screen.getByRole("heading", { name: `Comments (${count})` });
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getCurrentUser).mockResolvedValue({ id: "1", username: "dyre" });
  vi.spyOn(window, "confirm").mockReturnValue(true);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Comments", () => {
  it("shows the comments in order, with HTML as plain text", () => {
    renderComments();

    const items = screen.getAllByRole("listitem");
    expect(items[0]).toHaveTextContent("dyre on 2 January 2027");
    expect(within(items[0]).getByText("Mine")).toBeInTheDocument();
    expect(items[1]).toHaveTextContent("mille on 1 January 2027");
    expect(within(items[1]).getByText("<b>Nice</b>")).toBeInTheDocument();
    expect(heading(2)).toBeInTheDocument();
  });

  it("says when there are no comments", () => {
    renderComments([]);

    expect(screen.getByText("No comments yet.")).toBeInTheDocument();
    expect(heading(0)).toBeInTheDocument();
  });

  it("lets visitors read but not write or delete", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null);
    renderComments();

    expect(
      await screen.findByText(/You need to be logged in to comment/),
    ).toBeInTheDocument();
    expect(screen.getByText("Mine")).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("puts a new comment first and empties the field", async () => {
    vi.mocked(createComment).mockResolvedValue({
      comment: { ...own, id: "c3", content: "New one" },
    });
    renderComments();

    const field = await screen.findByLabelText(/Write a comment/);
    await userEvent.type(field, "New one");
    await userEvent.click(screen.getByRole("button", { name: "Post comment" }));

    expect(await screen.findByText("Comment posted.")).toBeInTheDocument();
    expect(createComment).toHaveBeenCalledWith("abc", "New one");
    expect(screen.getAllByRole("listitem")[0]).toHaveTextContent("New one");
    expect(heading(3)).toBeInTheDocument();
    expect(field).toHaveValue("");
  });

  it("doesn't send an empty comment", async () => {
    renderComments();

    await userEvent.type(await screen.findByLabelText(/Write a comment/), "  ");
    await userEvent.click(screen.getByRole("button", { name: "Post comment" }));

    expect(screen.getByText("Fill in this field.")).toBeInTheDocument();
    expect(createComment).not.toHaveBeenCalled();
  });

  it("keeps the text when posting fails", async () => {
    vi.mocked(createComment).mockResolvedValue({
      errors: { "": ["You have been logged out. Log in again."] },
    });
    renderComments();

    const field = await screen.findByLabelText(/Write a comment/);
    await userEvent.type(field, "New one");
    await userEvent.click(screen.getByRole("button", { name: "Post comment" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "You have been logged out.",
    );
    expect(field).toHaveValue("New one");
    expect(heading(2)).toBeInTheDocument();
  });

  it("deletes the user's own comment and moves the focus to the heading", async () => {
    vi.mocked(deleteComment).mockResolvedValue("deleted");
    renderComments();

    await userEvent.click(
      await screen.findByRole("button", { name: "Delete comment" }),
    );

    expect(await screen.findByText("Comment deleted.")).toBeInTheDocument();
    expect(deleteComment).toHaveBeenCalledWith("abc", "c2");
    expect(screen.queryByText("Mine")).not.toBeInTheDocument();
    expect(screen.getByText("<b>Nice</b>")).toBeInTheDocument();
    expect(heading(1)).toHaveFocus();
  });

  it("keeps the comment when the user changes their mind", async () => {
    vi.mocked(window.confirm).mockReturnValue(false);
    renderComments();

    await userEvent.click(
      await screen.findByRole("button", { name: "Delete comment" }),
    );

    expect(deleteComment).not.toHaveBeenCalled();
    expect(screen.getByText("Mine")).toBeInTheDocument();
  });

  it("keeps the comment and shows an error when deleting fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(deleteComment).mockRejectedValue(new Error("offline"));
    renderComments();

    await userEvent.click(
      await screen.findByRole("button", { name: "Delete comment" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not delete the comment. Try again.",
    );
    expect(screen.getByText("Mine")).toBeInTheDocument();
  });

  it("says so when the login has expired before deleting", async () => {
    vi.mocked(deleteComment).mockResolvedValue("loggedOut");
    renderComments();

    await userEvent.click(
      await screen.findByRole("button", { name: "Delete comment" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "You have been logged out. Log in again.",
    );
    expect(screen.getByText("Mine")).toBeInTheDocument();
  });
});
