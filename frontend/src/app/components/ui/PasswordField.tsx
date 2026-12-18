"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState, type ComponentProps } from "react";
import TextField from "./TextField";

type PasswordFieldProps = Omit<
  ComponentProps<typeof TextField>,
  "type" | "action"
>;

export default function PasswordField(props: PasswordFieldProps) {
  const [isVisible, setIsVisible] = useState(false);
  const Icon = isVisible ? EyeOff : Eye;

  return (
    <TextField
      {...props}
      type={isVisible ? "text" : "password"}
      autoCapitalize="none"
      spellCheck={false}
      action={
        <button
          type="button"
          aria-label={isVisible ? "Hide password" : "Show password"}
          onClick={() => setIsVisible(!isVisible)}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded text-neutral-600 hover:text-neutral-900"
        >
          <Icon aria-hidden="true" size={20} />
        </button>
      }
    />
  );
}
