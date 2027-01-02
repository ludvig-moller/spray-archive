import { createComment, type Comment } from "@/app/lib/comments";
import Button from "../ui/Button";
import TextArea from "../ui/TextArea";
import { useForm } from "../ui/useForm";

type CommentFormProps = {
  graffitiId: string;
  onPosted: (comment: Comment) => void;
};

export default function CommentForm({
  graffitiId,
  onPosted,
}: CommentFormProps) {
  const { formRef, errors, isSending, handleSubmit } = useForm<{
    comment: Comment;
  }>({
    send: (data) => createComment(graffitiId, String(data.get("content"))),
    onSuccess: ({ comment }, form) => {
      form.reset();
      onPosted(comment);
    },
  });

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      className="space-y-3"
    >
      {errors[""] && (
        <p role="alert" className="text-red-700">
          {errors[""].join(" ")}
        </p>
      )}
      <TextArea
        label="Write a comment"
        name="content"
        rows={3}
        maxLength={1000}
        hint="Up to 1000 characters."
        required
        errors={errors.content}
      />
      <Button type="submit">{isSending ? "Posting..." : "Post comment"}</Button>
    </form>
  );
}
