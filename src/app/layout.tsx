import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "CivicSignal | AI-Powered Civic Intelligence Platform",
  description:
    "Turning citizen signals into smarter civic action. AI triage, geospatial intelligence, duplicate detection, and urban operations command.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#0b100e] text-[#f1f5f3] selection:bg-[#b9f33d] selection:text-[#0c1409]">
        {children}
      </body>
    </html>
  );
}
