"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Moon, Sun } from "lucide-react";
import { Controls } from "./Frame";
import { useLanguage } from "./LanguageProvider";

type Props = {
  title: ReactNode;
  children: ReactNode;
  theme: "light" | "dark";
  onThemeChange: () => void;
};

export function WorkspaceHeader({ title, children, theme, onThemeChange }: Props) {
  const en = useLanguage().locale === "en";
  return (
    <header className="workspace-header">
      <div className="workspace-identity">
        <Link href="/select" className="workspace-back">
          <ArrowLeft size={16} />{en ? "Workspaces" : "Разделы"}
        </Link>
        <div className="workspace-title">{title}</div>
      </div>
      <div className="workspace-actions">
        {children}
        <div className="workspace-preferences">
          <Controls languageOnly />
          <button type="button" onClick={onThemeChange} aria-label={en ? "Toggle theme" : "Переключить тему"}>
            {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
          </button>
        </div>
      </div>
    </header>
  );
}
