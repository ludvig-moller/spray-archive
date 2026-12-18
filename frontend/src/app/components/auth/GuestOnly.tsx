"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "./AuthProvider";

export default function GuestOnly({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!user) return;

    router.replace("/");
    document.getElementById("main")?.focus();
  }, [user, router]);

  return user ? null : children;
}
