import { useId, type InputHTMLAttributes, type ReactNode } from "react";

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  name: string;
  hint?: string;
  errors?: string[];
  action?: ReactNode;
};

export default function TextField({
  label,
  hint,
  errors = [],
  action,
  required,
  ...props
}: TextFieldProps) {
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
      <div className="relative mt-1">
        <input
          id={id}
          required={required}
          aria-invalid={hasErrors}
          aria-describedby={describedBy || undefined}
          className={`w-full rounded border py-2 pl-3 ${action ? "pr-12" : "pr-3"} ${hasErrors ? "border-red-700" : "border-neutral-500"}`}
          {...props}
        />
        {action}
      </div>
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
