import type { Metadata, Viewport } from "next";
import { Andika, Geist_Mono, Zen_Kaku_Gothic_Antique } from "next/font/google";

import { AppShell } from "@/components/layout/AppShell";
import { themeBootScript } from "@/lib/themes";

import "./globals.css";

// English text. Andika is made for early readers: a single-storey "a"
// and "g", and clearly different I, l and 1.
const andika = Andika({
  variable: "--font-andika",
  weight: ["400", "700"],
  subsets: ["latin"],
});

// Japanese text, after Andika in the font stack (globals.css). Not
// preloaded: its Japanese glyphs load on demand, a chunk at a time.
const zenKakuGothicAntique = Zen_Kaku_Gothic_Antique({
  variable: "--font-zen-kaku-antique",
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  preload: false,
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ATLAS",
  description: "AI pronunciation trainer for Japanese learners of English",
  icons: {
    icon: "/icons/icon.svg",
    apple: "/icons/icon.svg",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "ATLAS",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#000000",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // The theme script sets inline styles on <html> before React loads.
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript() }} />
      </head>
      <body className={`${andika.variable} ${zenKakuGothicAntique.variable} ${geistMono.variable}`}>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
