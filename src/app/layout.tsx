import type { Metadata } from "next";
import {
  Fraunces,
  Plus_Jakarta_Sans,
  JetBrains_Mono,
  Caveat,
  Dancing_Script,
  Reenie_Beanie,
} from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  weight: ["600", "700", "800", "900"],
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

const caveat = Caveat({
  variable: "--font-caveat",
  subsets: ["latin"],
  weight: ["600", "700"],
});

const dancingScript = Dancing_Script({
  variable: "--font-dancing",
  subsets: ["latin"],
  weight: ["600", "700"],
});

const reenieBeanie = Reenie_Beanie({
  variable: "--font-reenie",
  subsets: ["latin"],
  weight: ["400"],
});

export const metadata: Metadata = {
  title: "NYE 2027 — Midnight Table & Gift Exchange",
  description:
    "A tactile, real-time New Year's Eve gathering: countdown, live wishes, chat, voice notes, and wrapped gifts.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${plusJakarta.variable} ${jetbrainsMono.variable} ${caveat.variable} ${dancingScript.variable} ${reenieBeanie.variable} h-full`}
    >
      <body className="min-h-full bg-[#1C1917] text-[#F5EFE6] font-sans antialiased selection:bg-[#EAB308] selection:text-[#1C1917]">
        {children}
      </body>
    </html>
  );
}
