import type { Metadata } from "next";
import "./globals.css";
import { LanguageProvider } from "../components/LanguageProvider";

export const metadata: Metadata = {
  title: "LNK — пространство для идей",
  description: "LNK объединяет заметки, файлы и бесконечный холст в одном цифровом пространстве.",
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
