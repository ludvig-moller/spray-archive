import type { Metadata } from "next";
import Header from "./components/layout/Header";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Spray Archive", template: "%s | Spray Arhcive" },
  description: "A map-based archive of graffiti from around the world.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <Header />
        <main id="main" tabIndex={-1}>
          {children}
        </main>
      </body>
    </html>
  );
}
