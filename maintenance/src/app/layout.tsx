import "./globals.css";
import type { ReactNode } from "react";
import type { Viewport } from "next";

export const metadata = {
  title: "HIFZ-MAINTENANCE | Yalerima Technologies Limited",
  description: "Control and maintenance platform for the Yalerima Hifz Management System, by Yalerima Technologies Limited.",
  authors: [{ name: "Yalerima Technologies Limited" }],
  creator: "Yalerima Technologies Limited",
  publisher: "Yalerima Technologies Limited",
  applicationName: "HIFZ-MAINTENANCE",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#1456ff" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (<html lang="en"><body>{children}</body></html>);
}
