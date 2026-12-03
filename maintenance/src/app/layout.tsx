import "./globals.css";
import type { ReactNode } from "react";

export const metadata = { title: "HIFZ-MAINTENANCE", description: "Control and maintenance platform for the Hifz ecosystem", robots: { index: false, follow: false } };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (<html lang="en"><body>{children}</body></html>);
}
