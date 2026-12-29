import Link from "next/link";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center">
      <h1 className="text-2xl font-bold">Page not found</h1>
      <p className="mt-2">The page you are looking for does not exist.</p>
      <Link href="/" className="mt-6 inline-block underline">
        Back to the map
      </Link>
    </div>
  );
}
