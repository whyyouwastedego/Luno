"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Menu, Moon, Sun, X } from "lucide-react";
import "./homepage.css";

type Theme = "light" | "dark";
type Locale = "ru" | "en";

const copy = {
  ru: {
    features: "Возможности", about: "О проекте", signIn: "Войти", start: "Начать работу",
    overline: "ПРОСТРАНСТВО ДЛЯ ТВОИХ ИДЕЙ",
    title: "Всё важное.\nВ одном месте.",
    intro: "Заметки, файлы и свободный холст. Собери свой рабочий процесс в одном пространстве.",
    explore: "Попробовать lnk",
    projects: "С НАМИ РАБОТАЮТ",
    aboutLabel: "О lnk",
    aboutTitle: "Место, где идеи обретают форму.",
    aboutText: "lnk помогает держать мысли, материалы и работу над проектами рядом. Без лишних окон и постоянных переключений.",
    toolsLabel: "ИНСТРУМЕНТЫ",
    toolsTitle: "Три инструмента. Одно пространство.",
    notes: "Заметки", notesText: "Фиксируй мысли, собирай материалы и возвращайся к ним, когда понадобится.", notesLink: "Перейти к заметкам",
    files: "Файлы", filesText: "Храни документы и изображения рядом с проектами и заметками.", filesLink: "Перейти к файлам",
    canvas: "Canvas", canvasText: "Работай с идеями на свободном холсте: размещай элементы и связывай их между собой.", canvasLink: "Открыть Canvas",
    canvasLabel: "CANVAS", canvasTitle: "Думай свободно.",
    canvasSectionText: "Бесконечное пространство для схем, планов и взаимосвязей. Начни с чистого листа и выстрой собственную картину.",
    powered: "Canvas powered by Excalidraw", home: "Дом для каждой идеи",
    ctaTitle: "Начни с одной идеи.", ctaText: "Остальное можно собрать здесь.", cta: "Создать пространство",
    principlesLabel: "ПРИНЦИПЫ", principlesTitle: "Ничего лишнего между тобой и работой.", simple: "Простота", simpleText: "Понятные инструменты без перегруженного интерфейса.", connected: "Связность", connectedText: "Заметки, файлы и идеи остаются рядом.", freedom: "Свобода", freedomText: "Организуй пространство под свой способ думать.", footer: "Пространство для твоих идей.", theme: "Тема", language: "Язык", light: "Светлая", dark: "Тёмная",
  },
  en: {
    features: "Features", about: "About", signIn: "Sign in", start: "Get started",
    overline: "A SPACE FOR YOUR IDEAS",
    title: "Everything that matters.\nIn one place.",
    intro: "Notes, files and an open canvas. Bring your workflow together in one space.",
    explore: "Try lnk",
    projects: "WORKING WITH",
    aboutLabel: "ABOUT lnk",
    aboutTitle: "A place where ideas take shape.",
    aboutText: "lnk keeps your thoughts, materials and project work close together. Fewer windows, fewer interruptions.",
    toolsLabel: "TOOLS",
    toolsTitle: "Three tools. One space.",
    notes: "Notes", notesText: "Capture thoughts, collect material and return to it whenever you need.", notesLink: "Go to notes",
    files: "Files", filesText: "Keep documents and images close to the projects and notes they belong to.", filesLink: "Go to files",
    canvas: "Canvas", canvasText: "Work with ideas on an open canvas. Place elements and connect them.", canvasLink: "Open Canvas",
    canvasLabel: "CANVAS", canvasTitle: "Think without limits.",
    canvasSectionText: "An open space for diagrams, plans and connections. Start with a blank page and build your own picture.",
    powered: "Canvas powered by Excalidraw", home: "A home for every idea",
    ctaTitle: "Start with one idea.", ctaText: "You can build the rest here.", cta: "Create your space",
    principlesLabel: "PRINCIPLES", principlesTitle: "Nothing between you and your work.", simple: "Simplicity", simpleText: "Clear tools without a crowded interface.", connected: "Connection", connectedText: "Notes, files and ideas stay close.", freedom: "Freedom", freedomText: "Shape the space around the way you think.", footer: "A space for your ideas.", theme: "Theme", language: "Language", light: "Light", dark: "Dark",
  },
} as const;

const partners = ["6-7 corp", "LOXA AI", "Wikiteku", "LOXA RPG", "TheDoubles"];

function Wave() {
  return <svg className="lnk-wave" viewBox="0 0 1440 150" preserveAspectRatio="none" aria-hidden="true">
    <path className="lnk-wave-line lnk-wave-line-main" d="M0 94 C180 94 230 42 390 54 C550 66 600 128 770 112 C940 96 1010 32 1170 48 C1300 60 1360 92 1440 78" />
    <path className="lnk-wave-line lnk-wave-line-secondary" d="M0 112 C180 112 245 68 395 76 C555 84 625 139 785 128 C955 116 1020 58 1175 65 C1310 72 1370 108 1440 96" />
    <path className="lnk-wave-line lnk-wave-line-fine" d="M0 76 C160 76 245 24 390 36 C545 48 610 106 765 94 C930 82 1005 18 1165 32 C1300 44 1360 74 1440 62" />
    <circle cx="770" cy="112" r="2.5" />
    <circle cx="1170" cy="48" r="2" />
  </svg>;
}

export default function Home() {
  const [theme, setTheme] = useState<Theme>("light");
  const [locale, setLocale] = useState<Locale>("ru");
  const [menuOpen, setMenuOpen] = useState(false);
  const t = copy[locale];

  useEffect(() => {
    const savedTheme = localStorage.getItem("luno-theme");
    const initialTheme: Theme = savedTheme === "dark" ? "dark" : "light";
    const initialLocale: Locale = localStorage.getItem("lnk-locale") === "en" ? "en" : "ru";
    setTheme(initialTheme);
    setLocale(initialLocale);
    document.documentElement.dataset.theme = initialTheme;
    document.documentElement.lang = initialLocale;
  }, []);

  useEffect(() => {
    const items = document.querySelectorAll<HTMLElement>("[data-reveal]");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      items.forEach((item) => item.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    items.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  function changeTheme(value: Theme) {
    setTheme(value);
    document.documentElement.dataset.theme = value;
    localStorage.setItem("luno-theme", value);
  }

  function changeLocale(value: Locale) {
    setLocale(value);
    document.documentElement.lang = value;
    localStorage.setItem("lnk-locale", value);
  }

  return (
    <main className="lnk-home">
      <header className="lnk-header">
        <Link className="lnk-wordmark" href="/" aria-label="lnk">lnk<span>.</span></Link>
        <button className="lnk-menu-button" type="button" aria-label={menuOpen ? "Закрыть меню" : "Открыть меню"} onClick={() => setMenuOpen((value) => !value)}>{menuOpen ? <X /> : <Menu />}</button>
        <nav className={menuOpen ? "lnk-nav is-open" : "lnk-nav"}>
          <Link href="/features" onClick={() => setMenuOpen(false)}>{t.features}</Link>
          <a href="#about" onClick={() => setMenuOpen(false)}>{t.about}</a>
          <div className="lnk-controls">
            <div className="lnk-toggle" aria-label={t.language}>
              <button type="button" className={locale === "ru" ? "selected" : ""} onClick={() => changeLocale("ru")}>RU</button>
              <button type="button" className={locale === "en" ? "selected" : ""} onClick={() => changeLocale("en")}>EN</button>
            </div>
            <div className="lnk-toggle lnk-theme-toggle" aria-label={t.theme}>
              <button type="button" className={theme === "light" ? "selected" : ""} onClick={() => changeTheme("light")} aria-label={t.light}><Sun size={15} /></button>
              <button type="button" className={theme === "dark" ? "selected" : ""} onClick={() => changeTheme("dark")} aria-label={t.dark}><Moon size={15} /></button>
            </div>
            <Link className="lnk-signin" href="/login">{t.signIn}</Link>
            <Link className="lnk-header-cta" href="/signup">{t.start}<ArrowUpRight size={15} /></Link>
          </div>
        </nav>
      </header>

      <section className="lnk-hero">
        <div className="lnk-hero-content">
          <span className="lnk-overline">{t.overline}</span>
          <h1>{t.title.split("\n").map((line) => <span key={line}>{line}</span>)}</h1>
          <p>{t.intro}</p>
          <Link className="lnk-button" href="/signup">{t.explore}<ArrowUpRight size={16} /></Link>
        </div>
        <Wave />
      </section>

      <section className="lnk-partners" aria-label={t.projects}>
        <span>{t.projects}</span>
        <div className="lnk-marquee" aria-label={t.projects}>
          <div className="lnk-marquee-track">
            {[...partners, ...partners].map((partner, index) => <b key={partner + index}>{partner}</b>)}
          </div>
        </div>
      </section>

      <section className="lnk-about" id="about" data-reveal>
        <span className="lnk-label">{t.aboutLabel}</span>
        <div><h2>{t.aboutTitle}</h2><p>{t.aboutText}</p></div>
      </section>

      <Wave />
      <section className="lnk-tools" id="features">
        <div className="lnk-section-head">
          <span className="lnk-label">{t.toolsLabel}</span>
          <h2>{t.toolsTitle}</h2>
        </div>
        <div className="lnk-tool-list">
          <article className="lnk-tool"><div><h3>{t.notes}</h3><p>{t.notesText}</p><Link href="/notes">{t.notesLink}<ArrowUpRight size={14} /></Link></div></article>
          <article className="lnk-tool" data-reveal><div><h3>{t.files}</h3><p>{t.filesText}</p><Link href="/files">{t.filesLink}<ArrowUpRight size={14} /></Link></div></article>
          <article className="lnk-tool" data-reveal><div><h3>{t.canvas}</h3><p>{t.canvasText}</p><Link href="/board">{t.canvasLink}<ArrowUpRight size={14} /></Link></div></article>
        </div>
      </section>

      <Wave />
      <section className="lnk-canvas" data-reveal>
        <span className="lnk-label">{t.canvasLabel}</span>
        <div className="lnk-canvas-copy"><h2>{t.canvasTitle}</h2><p>{t.canvasSectionText}</p><div className="lnk-canvas-foot"><span>{t.powered}</span><span>{t.home}</span></div></div>
      </section>

      <section className="lnk-principles" data-reveal>
        <div className="lnk-principles-heading"><span className="lnk-label">{t.principlesLabel}</span><h2>{t.principlesTitle}</h2></div>
        <div className="lnk-principles-list">
          <article><span className="lnk-mark" aria-hidden="true"><i /><i /><i /></span><div><h3>{t.simple}</h3><p>{t.simpleText}</p></div></article>
          <article><span className="lnk-mark" aria-hidden="true"><i /><i /><i /></span><div><h3>{t.connected}</h3><p>{t.connectedText}</p></div></article>
          <article><span className="lnk-mark" aria-hidden="true"><i /><i /><i /></span><div><h3>{t.freedom}</h3><p>{t.freedomText}</p></div></article>
        </div>
      </section>
      <Wave />
      <section className="lnk-closing" data-reveal>
        <span className="lnk-label">lnk</span>
        <h2>{t.ctaTitle}</h2>
        <p>{t.ctaText}</p>
        <Link className="lnk-button" href="/signup">{t.cta}<ArrowUpRight size={16} /></Link>
      </section>

      <footer className="lnk-footer">
        <Link className="lnk-wordmark" href="/">lnk<span>.</span></Link>
        <span>{t.footer}</span>
        <Link href="/features">{t.features}<ArrowUpRight size={14} /></Link>
      </footer>
    </main>
  );
}
