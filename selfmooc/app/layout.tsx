import type { Metadata } from "next";
import { Be_Vietnam_Pro, Bricolage_Grotesque, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "./components/ui/ToastProvider";

const bricolage = Bricolage_Grotesque({
  subsets: ["vietnamese", "latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const beVietnam = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SelfMOOC - Nền tảng học tập",
  description: "Nền tảng học tập và quản lý lớp học trực tuyến",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={`${bricolage.variable} ${beVietnam.variable} ${jetbrainsMono.variable}`}
    >
      <body className="font-sans antialiased bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
