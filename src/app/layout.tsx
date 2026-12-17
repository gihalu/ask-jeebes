import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Geist, Geist_Mono, Source_Serif_4 } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Jeebes speaks in a serif; load one so it doesn't fall back to Times.
const sourceSerif = Source_Serif_4({
  variable: "--font-source-serif",
  subsets: ["latin"],
});

const TITLE = "Ask Jeebes | Aaron Wagner's portfolio concierge";
const DESCRIPTION =
  "Ask a digital butler about Aaron Wagner's frontend engineering experience. Built with Next.js and React, with answers from Cerebras and Gemini.";

// The preview image comes from opengraph-image.tsx; Next.js adds its tags.
export const metadata: Metadata = {
  metadataBase: new URL("https://ask-jeebes.vercel.app"),
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Ask Jeebes",
    title: TITLE,
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${sourceSerif.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        {/* Vercel Web Analytics: counts visits once Analytics is enabled in the Vercel project. */}
        <Analytics />
      </body>
    </html>
  );
}
