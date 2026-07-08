import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { PortfolioBanner } from "@/components/PortfolioBanner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Portfolio Finance & IA — Roseline Ngom",
  description:
    "Cinq démos de pilotage financier pour un réseau de santé fictif (MediGroupe Santé) : dashboard, business review IA, assistant IA, cockpit d'atterrissage et agent trésorerie.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <PortfolioBanner />
        {children}
      </body>
    </html>
  );
}
