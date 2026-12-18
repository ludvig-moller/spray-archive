import Link from "next/link";
import GuestOnly from "../components/auth/GuestOnly";
import LoginForm from "../components/auth/LoginForm";

export const metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <GuestOnly>
      <div className="mx-auto max-w-md px-4 py-12">
        <h1 className="mb-6 text-2xl font-bold">Log in</h1>
        <LoginForm />
        <p className="mt-6">
          No account yet?{" "}
          <Link href="/register" className="underline">
            Create an account
          </Link>
        </p>
      </div>
    </GuestOnly>
  );
}
