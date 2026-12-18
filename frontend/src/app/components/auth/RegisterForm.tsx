"use client";

import { register } from "@/app/lib/auth";
import Button from "../ui/Button";
import PasswordField from "../ui/PasswordField";
import TextField from "../ui/TextField";
import { useAuthForm } from "./useAuthForm";

export default function RegisterForm() {
  const { formRef, errors, isSending, handleSubmit } = useAuthForm((data) =>
    register({
      username: String(data.get("username")).trim(),
      email: String(data.get("email")).trim(),
      password: String(data.get("password")),
    }),
  );

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      className="space-y-4"
    >
      {errors[""] && (
        <p role="alert" className="text-red-700">
          {errors[""].join(" ")}
        </p>
      )}
      <TextField
        label="Username"
        name="username"
        hint="3-50 characters: letters a-z, digits, hyphens, dots and underscores."
        autoComplete="username"
        autoCapitalize="none"
        maxLength={50}
        required
        errors={errors.username}
      />
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        maxLength={256}
        required
        errors={errors.email}
      />
      <PasswordField
        label="Password"
        name="password"
        hint="At least 10 characters, with a digit, a lowercase and an uppercase letter."
        autoComplete="new-password"
        maxLength={128}
        required
        errors={errors.password}
      />
      <Button type="submit">
        {isSending ? "Creating account..." : "Create account"}
      </Button>
    </form>
  );
}
