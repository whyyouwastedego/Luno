import type { Metadata } from "next";
import "./globals.css";
import { LanguageProvider } from "../components/LanguageProvider";

export const metadata: Metadata = {
  title: "Léron — пространство для идей",
  description: "Думай шире. Создавай вместе. Пространство для идей, планов и совместной работы.",
  icons: {
    icon: [{ url: "/luno-favicon.svg", type: "image/svg+xml" }],
    shortcut: "/luno-favicon.svg",
    apple: "/luno-favicon.svg",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <body><LanguageProvider>{children}</LanguageProvider></body>
    </html>
  );
}
