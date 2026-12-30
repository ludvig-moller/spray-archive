"use client";

import Form from "next/form";
import Link from "next/link";
import { useEffect, useId, useRef } from "react";
import Button from "../ui/Button";

type TagFilterProps = {
  tag?: string;
};

export default function TagFilter({ tag = "" }: TagFilterProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.form?.reset();
  }, [tag]);

  return (
    <Form
      action="/"
      role="search"
      className="flex items-center gap-2 rounded-full bg-white py-1.5 pr-1.5 pl-4 shadow-md sm:gap-3 sm:px-7 sm:py-3"
    >
      <label htmlFor={id} className="shrink-0 font-medium max-sm:capitalize">
        <span className="max-sm:sr-only">Filter by</span> tag
      </label>
      <input
        ref={inputRef}
        id={id}
        name="tag"
        defaultValue={tag}
        maxLength={20}
        autoCapitalize="characters"
        className="w-full min-w-0 rounded border border-neutral-500 px-3 py-2 max-sm:rounded-full max-sm:py-1.5 sm:w-60"
      />
      <Button type="submit" className="max-sm:rounded-full max-sm:py-1.5">
        Filter
      </Button>
      {tag && (
        <Link
          href="/"
          onClick={() => inputRef.current?.focus()}
          className="underline max-sm:mr-2.5"
        >
          Clear <span className="sr-only">filter</span>
        </Link>
      )}
    </Form>
  );
}
