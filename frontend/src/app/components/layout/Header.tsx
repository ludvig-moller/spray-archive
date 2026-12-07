import Link from "next/link";
import NavLink from "./NavLink";

export default function Header() {
  return (
    <header className="flex items-center justify-between border-b px-4 py-3">
      <Link href="/" className="font-bold">
        Spray Archive
      </Link>
      <nav aria-label="Main">
        <ul className="flex gap-4">
          <li>
            <NavLink href="/">Map</NavLink>
          </li>
          <li>
            <NavLink href="/upload">Upload</NavLink>
          </li>
          <li>
            <NavLink href="/login">Log in</NavLink>
          </li>
          <li>
            <NavLink href="/register">Register</NavLink>
          </li>
        </ul>
      </nav>
    </header>
  );
}
