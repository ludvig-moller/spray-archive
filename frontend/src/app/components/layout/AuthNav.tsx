"use client";

import { useRouter } from "next/navigation";
import { useAuth } from "../auth/AuthProvider";
import { useState } from "react";
import NavLink from "./NavLink";
import { logout } from "@/app/lib/auth";

export default function AuthNav() {
  const { user, setUser } = useAuth();
  const router = useRouter();
  const [error, setError] = useState("");

  async function handleLogout() {
    setError("");

    try {
      await logout();
    } catch (error) {
      console.error(error);
      setError("Could not log out. Try again.");
      return;
    }

    setUser(null);
    router.push("/");

    document.getElementById("main")?.focus();
  }

  if (user === undefined) return null;

  if (user === null) {
    return (
      <>
        <li>
          <NavLink href="/login">Log in</NavLink>
        </li>
        <li>
          <NavLink href="/register">Register</NavLink>
        </li>
      </>
    );
  }

  return (
    <li className="flex items-center gap-2">
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <button
        type="button"
        onClick={handleLogout}
        className="cursor-pointer hover:underline"
      >
        Log out
      </button>
    </li>
  );
}
