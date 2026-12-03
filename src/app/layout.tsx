import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Yalerima Hifz Management System",
  description: "A modern platform for managing Hifz learning, students, teachers, and families.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
