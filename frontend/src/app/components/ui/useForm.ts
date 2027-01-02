import { useEffect, useRef, useState, type SubmitEvent } from "react";
import type { FormErrors } from "@/app/lib/forms";

function findEmptyFields(form: HTMLFormElement): FormErrors {
  const errors: FormErrors = {};

  for (const input of form.querySelectorAll<
    HTMLInputElement | HTMLTextAreaElement
  >("input[required], textarea[required]")) {
    if (!input.value.trim()) errors[input.name] = ["Fill in this field."];
  }

  return errors;
}

type UseFormOptions<T> = {
  send: (data: FormData) => Promise<T | { errors: FormErrors }>;
  onSuccess: (result: T, form: HTMLFormElement) => void;
  validate?: (form: HTMLFormElement) => FormErrors;
};

export function useForm<T extends object>({
  send,
  onSuccess,
  validate,
}: UseFormOptions<T>) {
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    formRef.current
      ?.querySelector<HTMLElement>('[aria-invalid="true"]')
      ?.focus();
  }, [errors]);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSending) return;

    const form = event.currentTarget;
    const browserErrors = { ...findEmptyFields(form), ...validate?.(form) };
    setErrors(browserErrors);
    if (Object.keys(browserErrors).length > 0) return;

    setIsSending(true);
    try {
      const result = await send(new FormData(form));

      if ("errors" in result) {
        setErrors(result.errors);
      } else {
        onSuccess(result, form);
      }
    } catch (error) {
      console.error(error);
      setErrors({ "": ["Something went wrong. Please try again."] });
    } finally {
      setIsSending(false);
    }
  }

  return { formRef, errors, isSending, handleSubmit };
}
