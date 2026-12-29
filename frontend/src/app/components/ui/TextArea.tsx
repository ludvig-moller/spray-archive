import { useId, type TextareaHTMLAttributes } from "react";

type TextAreaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  name: string;
  hint?: string;
  errors?: string[];
};

export default function TextArea({
  label,
  hint,
  errors = [],
  required,
  ...props
}: TextAreaProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const hasErrors = errors.length > 0;

  const describedBy = [hint && hintId, hasErrors && errorId]
    .filter(Boolean)
    .join(" ");

  return (
    <div>
      <label htmlFor={id} className="font-medium">
        {label} {required ? "(required)" : "(optional)"}
      </label>
      {hint && (
        <p id={hintId} className="text-sm text-neutral-600">
          {hint}
        </p>
      )}
      <textarea
        id={id}
        required={required}
        aria-invalid={hasErrors}
        aria-describedby={describedBy || undefined}
        className={`mt-1 block w-full rounded border px-3 py-2 ${hasErrors ? "border-red-700" : "border-neutral-500"}`}
        {...props}
      />
      {hasErrors && (
        <ul id={errorId} className="mt-1 text-sm text-red-700">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
