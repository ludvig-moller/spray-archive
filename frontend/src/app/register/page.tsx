import Link from "next/link";
import GuestOnly from "../components/auth/GuestOnly";
import RegisterForm from "../components/auth/RegisterForm";

export const metadata = { title: "Register" };

export default function RegisterPage() {
  return (
    <GuestOnly>
      <div className="mx-auto max-w-md px-4 py-12">
        <h1 className="mb-6 text-2xl font-bold">Create an account</h1>
        <RegisterForm />
        <p className="mt-6">
          Already have an account?{" "}
          <Link href="/login" className="underline">
            Log in
          </Link>
        </p>
      </div>
    </GuestOnly>
  );
}
