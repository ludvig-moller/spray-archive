import type { ButtonHTMLAttributes } from "react";

const variants = {
  primary: "bg-neutral-900 text-white hover:bg-neutral-700",
  secondary: "border border-neutral-900 hover:bg-neutral-100",
};

type ButtonVariant = keyof typeof variants;

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
};

export function buttonClasses(variant: ButtonVariant) {
  return `rounded px-4 py-2 font-medium disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]}`;
}

export default function Button({
  variant = "primary",
  type = "button",
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`${buttonClasses(variant)} ${className}`}
      {...props}
    />
  );
}
