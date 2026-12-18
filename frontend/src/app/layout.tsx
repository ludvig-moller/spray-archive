import type { Metadata } from "next";
import Header from "./components/layout/Header";
import "./globals.css";
import AuthProvider from "./components/auth/AuthProvider";

export const metadata: Metadata = {
  title: { default: "Spray Archive", template: "%s | Spray Archive" },
  description: "A map-based archive of graffiti from around the world.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="flex min-h-dvh flex-col">
        <AuthProvider>
          <Header />
          <main id="main" tabIndex={-1} className="relative flex-1">
            {children}
          </main>
        </AuthProvider>
      </body>
    </html>
  );
}
