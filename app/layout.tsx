import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";

const body = Inter({ subsets: ["latin"], variable: "--font-body" });
const display = Playfair_Display({ subsets: ["latin"], variable: "--font-display", style: ["normal", "italic"] });

export const metadata: Metadata = {
  title: "SignalCheck: hear what customers did, not what they said to be nice",
  description:
    "An AI agent that reads your customer-discovery interviews, separates real evidence from polite noise, and shows where your gut and the evidence disagree. You make every decision.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${body.variable} ${display.variable}`}>
      <body>{children}</body>
    </html>
  );
}
