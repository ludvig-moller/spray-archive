import { useEffect, useRef, useState, type SubmitEvent } from "react";
import type { AuthResult, FormErrors } from "@/app/lib/auth";
import { useAuth } from "./AuthProvider";

function findEmptyFields(form: HTMLFormElement): FormErrors {
  const errors: FormErrors = {};

  for (const input of form.querySelectorAll<HTMLInputElement>(
    "input[required]",
  )) {
    if (!input.value.trim()) errors[input.name] = ["Fill in this field."];
  }

  return errors;
}

export function useAuthForm(send: (data: FormData) => Promise<AuthResult>) {
  const { setUser } = useAuth();
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    formRef.current
      ?.querySelector<HTMLInputElement>('[aria-invalid="true"]')
      ?.focus();
  }, [errors]);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSending) return;

    const form = event.currentTarget;
    const emptyFields = findEmptyFields(form);
    setErrors(emptyFields);
    if (Object.keys(emptyFields).length > 0) return;

    setIsSending(true);
    try {
      const result = await send(new FormData(form));

      if ("errors" in result) {
        setErrors(result.errors);
      } else {
        setUser(result.user);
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
