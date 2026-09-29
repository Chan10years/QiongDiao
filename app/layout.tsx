import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import "./globals.css";
import "./final-ui-polish.css";
import "../public/fonts/noto-sans-sc/font.css";
import "./island.css";

export const metadata: Metadata = {
  title: "海南风味 · 虚拟调饮",
  description: "拍下手边饮品，自由调配，预览这一杯的海南风味。",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#c9f1e4",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
