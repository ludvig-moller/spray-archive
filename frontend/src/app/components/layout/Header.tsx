import Link from "next/link";
import NavLink from "./NavLink";
import AuthNav from "./AuthNav";

export default function Header() {
  return (
    <header className="flex min-h-16 items-center justify-between border-b px-4">
      <Link href="/" className="font-bold">
        Spray Archive
      </Link>
      <nav aria-label="Main">
        <ul className="flex items-center gap-4">
          <li>
            <NavLink href="/">Map</NavLink>
          </li>
          <li>
            <NavLink href="/upload">Upload</NavLink>
          </li>
          <AuthNav />
        </ul>
      </nav>
    </header>
  );
}
