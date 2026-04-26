import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { AppShell } from "@/components/layout/AppShell";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ClawOps · Autonomous PM OS",
  description: "Goal-first PM OS for human and AI project operations.",
  icons: {
    icon: "/clawops-icon.svg",
    shortcut: "/clawops-icon.svg",
    apple: "/clawops-icon.svg",
  },
  openGraph: {
    title: "ClawOps · Autonomous PM OS",
    description: "Goal-first PM OS for human and AI project operations.",
    images: ["/clawops-icon.svg"],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
