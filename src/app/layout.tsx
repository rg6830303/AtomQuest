import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AtomQuest — Goal Setting & Tracking Portal",
  description:
    "In-house goal setting, alignment, quarterly check-ins, and performance visibility.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
