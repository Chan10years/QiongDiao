import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { PortraitShell } from "@/components/agriculture/portrait-shell";
import { CircleTransition } from "@/components/agriculture/circle-transition";

import "./globals.css";
import "./final-ui-polish.css";
import "../public/fonts/noto-sans-sc/font.css";
import "./island.css";
import "./agriculture.css";
import "./portrait-shell.css";

export const metadata: Metadata = {
  title: "海南风味 · 从农园到杯中",
  description: "走进海南农园，体验采收与加工，读懂一杯饮品背后的农业与文化。",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#c9f1e4",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>
        <CircleTransition>
          <PortraitShell>{children}</PortraitShell>
        </CircleTransition>
      </body>
    </html>
  );
}
