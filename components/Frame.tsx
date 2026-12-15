"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  FileText,
  FolderClosed,
  PanelsTopLeft,
  Moon,
  Sun,
} from "lucide-react";
import { useLanguage } from "./LanguageProvider";

export function Controls({ languageOnly = false }: { languageOnly?: boolean }) {
  const { locale, toggle } = useLanguage();
  function change() {
    const root = document.documentElement;
    const theme = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = theme;
    try {
      localStorage.setItem("lnk-theme", theme);
    } catch {}
  }
  return (
    <div className="prefs">
      <button
        type="button"
        onClick={toggle}
        aria-label={
          locale === "ru" ? "Switch to English" : "Переключить на русский"
        }
      >
        {locale === "ru" ? "EN" : "RU"}
      </button>
      {!languageOnly && (
        <button type="button" onClick={change} aria-label="Переключить тему">
          <Moon size={17} />
          <Sun size={17} />
        </button>
      )}
    </div>
  );
}
export function Mast({ privateArea = false }: { privateArea?: boolean }) {
  const { locale } = useLanguage(),
    en = locale === "en",
    path = usePathname();
  return (
    <header className="mast">
      <Link className="mark" href="/">
        lnk67
      </Link>
      <nav>
        <Link
          href="/features"
          aria-current={path === "/features" ? "page" : undefined}
        >
          {en ? "Features" : "Возможности"}
        </Link>
        <Link href="/#about">{en ? "About" : "О проекте"}</Link>
      </nav>
      <Controls />
      {privateArea ? (
        <Link href="/">{en ? "Home" : "На главную"}</Link>
      ) : (
        <Link className="entry" href={path === "/login" ? "/signup" : "/login"}>
          {path === "/login"
            ? en
              ? "Sign up"
              : "Регистрация"
            : en
              ? "Sign in"
              : "Войти"}{" "}
          <ArrowUpRight size={16} />
        </Link>
      )}
    </header>
  );
}
export function IndexLinks() {
  const en = useLanguage().locale === "en";
  return (
    <nav className="index-links">
      {[
        {
          path: "notes",
          icon: FileText,
          label: en ? "Notes" : "Заметки",
          text: en
            ? "Write, organize and restore earlier drafts."
            : "Записи, папки и история версий",
        },
        {
          path: "files",
          icon: FolderClosed,
          label: en ? "Files" : "Файлы",
          text: en
            ? "Find attachments and their original notes."
            : "Вложения и ссылки на исходные заметки",
        },
        {
          path: "board",
          icon: PanelsTopLeft,
          label: en ? "Board" : "Доска",
          text: en
            ? "Connect ideas on an infinite canvas."
            : "Схемы и связи на бесконечном холсте",
        },
      ].map(({ path, icon: Icon, label, text }) => (
        <Link key={path} href={"/" + path}>
          <Icon strokeWidth={1.4} />
          <strong>{label}</strong>
          <span>{text}</span>
          <ArrowUpRight />
        </Link>
      ))}
    </nav>
  );
}
export function Foot() {
  return (
    <footer className="foot">
      <Link className="mark" href="/">
        lnk67
      </Link>
      <a href="mailto:hello@luno.space">
        Обратная связь <ArrowUpRight size={15} />
      </a>
    </footer>
  );
}
