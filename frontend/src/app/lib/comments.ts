import { serverApiUrl } from "./api";
import type { FormErrors } from "./forms";

export type Comment = {
  id: string;
  content: string;
  createdAt: string;
  username: string;
};

export type CreateCommentResult = { comment: Comment } | { errors: FormErrors };

export const LOGGED_OUT = "You have been logged out. Log in again.";

function commentsPath(graffitiId: string) {
  return `/api/graffiti/${encodeURIComponent(graffitiId)}/comments`;
}

export async function getComments(graffitiId: string): Promise<Comment[]> {
  const response = await fetch(serverApiUrl(commentsPath(graffitiId)), {
    cache: "no-store",
  });

  if (response.status === 404) return [];

  if (!response.ok) {
    throw new Error(`Could not load the comments (status ${response.status})`);
  }

  return response.json();
}

export async function createComment(
  graffitiId: string,
  content: string,
): Promise<CreateCommentResult> {
  const response = await fetch(commentsPath(graffitiId), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content }),
  });

  if (response.ok) {
    return { comment: await response.json() };
  }

  if (response.status === 400) {
    const problem: { errors: FormErrors } = await response.json();
    return { errors: problem.errors };
  }

  if (response.status === 401) {
    return { errors: { "": [LOGGED_OUT] } };
  }

  throw new Error(`Could not post the comment (status ${response.status})`);
}

export async function deleteComment(
  graffitiId: string,
  commentId: string,
): Promise<"deleted" | "loggedOut"> {
  const response = await fetch(
    `${commentsPath(graffitiId)}/${encodeURIComponent(commentId)}`,
    { method: "DELETE" },
  );

  if (response.ok || response.status === 404) return "deleted";
  if (response.status === 401) return "loggedOut";

  throw new Error(`Could not delete the comment (status ${response.status})`);
}
