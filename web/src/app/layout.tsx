import type { Metadata } from "next";
import type { ReactNode } from "react";
import { business } from "@/config/business";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ContactActions } from "@/components/ContactActions";
import "@fontsource/poppins/latin-400.css";
import "@fontsource/poppins/latin-700.css";
import "@fontsource/poppins/latin-800.css";
import "@fontsource/poppins/latin-900.css";
import "./globals.css";
import "./navigation.css";
import "./templates.css";
import "./content-base.css";
import "./content.css";
import "./usability.css";
import "./local-work.css";
import "./consent.css";
import "./portfolio.css";
import "./service.css";
import "./home.css";
import "./menu.css";

export const metadata: Metadata = {
  metadataBase: new URL(business.origin),
  title: business.name,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        <Header />
        <main id="main" tabIndex={-1}>{children}</main>
        <Footer />
        <ContactActions mobile />
      </body>
    </html>
  );
}
