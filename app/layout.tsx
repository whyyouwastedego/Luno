import type { Metadata } from "next";
import "./globals.css";
import { LanguageProvider } from "../components/LanguageProvider";

export const metadata: Metadata = {
  title: "lnk67",
  description: "lnk67 — заметки, файлы и холст для повседневной работы.",
  icons: {
    icon: [{ url: "/lnk-mark.svg", type: "image/svg+xml" }],
    shortcut: "/lnk-mark.svg",
    apple: "/apple-touch-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{document.documentElement.dataset.theme=(localStorage.getItem('lnk-theme')||localStorage.getItem('luno-theme'))==='dark'?'dark':'light'}catch{}",
          }}
        />
      </head>
      <body>
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
