"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type NavLibkProps = {
  href: string;
  children: React.ReactNode;
};

export default function NavLink({ href, children }: NavLibkProps) {
  const pathname = usePathname();
  const isActive = pathname === href;

  return (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
      className={
        isActive ? "font-bold underline underline-offset-4" : "hover:underline"
      }
    >
      {children}
    </Link>
  );
}
