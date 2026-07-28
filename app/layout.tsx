import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";

import { Providers } from "@/components/providers";

import "./globals.css";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});

const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: {
    default: "Somgo Live",
    template: "%s · Somgo Live",
  },
  description:
    "라이브 커머스 스트리밍 — 실시간 채팅, 원클릭 결제, 양방향 보이스",
  applicationName: "Somgo Live",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#e11d48",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body
        className={`${geistSans.variable} ${geistMono.variable} min-h-dvh font-[family-name:var(--font-geist-sans)] antialiased`}
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
