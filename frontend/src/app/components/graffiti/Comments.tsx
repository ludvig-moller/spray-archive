"use client";

import { useRef, useState } from "react";
import { deleteComment, LOGGED_OUT, type Comment } from "@/app/lib/comments";
import { formatDate } from "@/app/lib/dates";
import { useAuth } from "../auth/AuthProvider";
import LoggedInOnly from "../auth/LoggedInOnly";
import CommentForm from "./CommentForm";

type CommentsProps = {
  graffitiId: string;
  initialComments: Comment[];
};

export default function Comments({
  graffitiId,
  initialComments,
}: CommentsProps) {
  const { user } = useAuth();
  const [comments, setComments] = useState(initialComments);
  const [status, setStatus] = useState("");
  const [deleteError, setDeleteError] = useState<{
    commentId: string;
    message: string;
  }>();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const isDeleting = useRef(false);

  function handlePosted(comment: Comment) {
    setComments((current) => [comment, ...current]);
    setStatus("Comment posted.");
  }

  async function handleDelete(commentId: string) {
    if (isDeleting.current) return;
    if (!window.confirm("Delete this comment? This can't be undone.")) return;

    isDeleting.current = true;
    setStatus("");
    setDeleteError(undefined);

    try {
      const result = await deleteComment(graffitiId, commentId);

      if (result === "loggedOut") {
        setDeleteError({ commentId, message: LOGGED_OUT });
        return;
      }

      setComments((current) => current.filter(({ id }) => id !== commentId));
      setStatus("Comment deleted.");
      headingRef.current?.focus();
    } catch (error) {
      console.error(error);
      setDeleteError({
        commentId,
        message: "Could not delete the comment. Try again.",
      });
    } finally {
      isDeleting.current = false;
    }
  }

  return (
    <section aria-labelledby="comments-heading" className="space-y-4">
      <h2
        id="comments-heading"
        ref={headingRef}
        tabIndex={-1}
        className="text-xl font-bold"
      >
        Comments ({comments.length})
      </h2>

      <LoggedInOnly action="comment">
        <CommentForm graffitiId={graffitiId} onPosted={handlePosted} />
      </LoggedInOnly>

      <p role="status" className="text-sm">
        {status}
      </p>

      {comments.length === 0 ? (
        <p>No comments yet.</p>
      ) : (
        <ul className="divide-y divide-neutral-300">
          {comments.map(({ id, content, createdAt, username }) => (
            <li key={id} className="space-y-1 py-4">
              <p className="text-sm text-neutral-600">
                <span className="font-medium text-neutral-900">{username}</span>{" "}
                on <time dateTime={createdAt}>{formatDate(createdAt)}</time>
              </p>
              <p
                id={`comment-${id}`}
                className="wrap-anywhere whitespace-pre-line"
              >
                {content}
              </p>
              {user?.username === username && (
                <button
                  type="button"
                  onClick={() => handleDelete(id)}
                  aria-describedby={`comment-${id}`}
                  className="cursor-pointer text-sm underline"
                >
                  Delete <span className="sr-only">comment</span>
                </button>
              )}
              {deleteError?.commentId === id && (
                <p role="alert" className="text-sm text-red-700">
                  {deleteError.message}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
