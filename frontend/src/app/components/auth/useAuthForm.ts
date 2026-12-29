import type { AuthResult, User } from "@/app/lib/auth";
import { useForm } from "../ui/useForm";
import { useAuth } from "./AuthProvider";

export function useAuthForm(send: (data: FormData) => Promise<AuthResult>) {
  const { setUser } = useAuth();

  return useForm<{ user: User }>({
    send,
    onSuccess: (result) => setUser(result.user),
  });
}
