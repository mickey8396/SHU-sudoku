import type { Metadata, Viewport } from "next";
import "./globals.css";

const origin = process.env.URL ?? "https://shu-sudoku-mickey8396.netlify.app";
const appIcon = "/icons/site81/site81-icon-192.png";
const appleTouchIcon = "/icons/site81/site81-icon-180.png";
const title = "SITE 81｜81 格，不接受差不多";
const description =
  "Designer for Designer。無廣告、可離線遊玩的設計師數獨，提供每日挑戰、自由遊玩與本機日期紀錄。";

export const metadata: Metadata = {
  metadataBase: new URL(origin),
  title,
  description,
  applicationName: "SITE 81",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [{ url: appIcon, sizes: "192x192", type: "image/png" }],
    shortcut: [{ url: appIcon, sizes: "192x192", type: "image/png" }],
    apple: [{ url: appleTouchIcon, sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "SITE 81",
  },
  keywords: ["SITE 81", "數獨", "Sudoku", "每日挑戰", "離線遊戲", "設計師"],
  openGraph: {
    title,
    description: "Designer for Designer。81 格，不接受差不多。",
    type: "website",
    locale: "zh_TW",
    url: origin,
    images: [{ url: `${origin}/og.png`, width: 1536, height: 1024, alt: "SITE 81 數獨" }],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [`${origin}/og.png`],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#e9e6dc" },
    { media: "(prefers-color-scheme: dark)", color: "#22211e" },
  ],
  colorScheme: "light dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-Hant">
      <body>{children}</body>
    </html>
  );
}
