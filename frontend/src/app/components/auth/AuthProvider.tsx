"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { getCurrentUser, type User } from "@/app/lib/auth";

type AuthContextValue = {
  user: User | null | undefined;
  setUser: (user: User | null) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const auth = useContext(AuthContext);

  if (!auth) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return auth;
}

export default function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<User | null>();

  useEffect(() => {
    const controller = new AbortController();

    getCurrentUser(controller.signal)
      .catch((error) => {
        if (!controller.signal.aborted) console.error(error);
        return null;
      })
      .then((loadedUser) => {
        if (controller.signal.aborted) return;

        setUser((current) => (current === undefined ? loadedUser : current));
      });

    return () => controller.abort();
  }, []);

  return <AuthContext value={{ user, setUser }}>{children}</AuthContext>;
}
