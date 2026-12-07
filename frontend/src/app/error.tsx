"use client";

import { useEffect } from "react";
import Button from "./components/ui/Button";

export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center">
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p className="mt-2">
        Please try again. If it keeps happening, come back later.
      </p>
      <Button onClick={() => retry()} className="mt-6">
        Try Again
      </Button>
    </div>
  );
}
