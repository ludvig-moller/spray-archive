"use client";

import { login } from "@/app/lib/auth";
import Button from "../ui/Button";
import TextField from "../ui/TextField";
import { useAuthForm } from "./useAuthForm";
import PasswordField from "../ui/PasswordField";

export default function LoginForm() {
  const { formRef, errors, isSending, handleSubmit } = useAuthForm((data) =>
    login({
      usernameOrEmail: String(data.get("usernameOrEmail")).trim(),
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
        label="Username or email"
        name="usernameOrEmail"
        autoComplete="username"
        autoCapitalize="none"
        maxLength={256}
        required
        errors={errors.usernameOrEmail}
      />
      <PasswordField
        label="Password"
        name="password"
        autoComplete="current-password"
        maxLength={128}
        required
        errors={errors.password}
      />
      <Button type="submit">{isSending ? "Logging in..." : "Log in"}</Button>
    </form>
  );
}
