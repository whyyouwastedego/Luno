import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Luno — пространство для идей",
  description: "Думай шире. Создавай вместе. Пространство для идей, планов и совместной работы.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
