import type { Metadata } from "next";
import type { ReactNode } from "react";
import { business } from "@/config/business";
import "@fontsource/poppins/latin-400.css";
import "@fontsource/poppins/latin-700.css";
import "@fontsource/poppins/latin-800.css";
import "@fontsource/poppins/latin-900.css";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(business.origin),
  title: business.name,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        <main id="main" tabIndex={-1}>{children}</main>
      </body>
    </html>
  );
}
