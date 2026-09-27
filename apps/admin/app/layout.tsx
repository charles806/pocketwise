import type { Metadata, Viewport } from "next";
import "./globals.css";
import Providers from "./providers";
import { AdminAuthProvider } from "../context/AdminAuthContext";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "PocketWise Admin",
  description:
    "PocketWise admin dashboard for account management, transactions, and revenue tracking.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>
        <Providers>
          <AdminAuthProvider>{children}</AdminAuthProvider>
        </Providers>
      </body>
    </html>
  );
}
