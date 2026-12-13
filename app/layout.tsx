import type { Metadata } from "next";
import "./globals.css";
import { LanguageProvider } from "../components/LanguageProvider";

export const metadata: Metadata = {
  title: "Luno — пространство для идей",
  description: "Думай шире. Создавай вместе. Пространство для идей, планов и совместной работы.",
  icons: {
    icon: [{ url: "/luno-mark.svg", type: "image/svg+xml" }],
    shortcut: "/luno-mark.svg",
    apple: "/apple-touch-icon.png",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <body><LanguageProvider>{children}</LanguageProvider></body>
    </html>
  );
}
