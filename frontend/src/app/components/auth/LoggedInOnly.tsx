"use client";

import Link from "next/link";
import { useAuth } from "./AuthProvider";

type LoggedInOnlyProps = {
  action: string;
  children: React.ReactNode;
};

export default function LoggedInOnly({ action, children }: LoggedInOnlyProps) {
  const { user } = useAuth();

  if (user === undefined) return null;

  if (user === null) {
    return (
      <p>
        You need to be logged in to {action}.{" "}
        <Link href="/login" className="underline">
          Log in
        </Link>{" "}
        or{" "}
        <Link href="/register" className="underline">
          create an account
        </Link>
        .
      </p>
    );
  }

  return children;
}
