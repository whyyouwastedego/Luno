"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Menu, Moon, Sun, X } from "lucide-react";
import "./homepage.css";

type Theme = "light" | "dark";
type Locale = "ru" | "en";

const copy = {
  ru: {
    features: "Инструменты", about: "О lnk67", signIn: "Войти", start: "Начать работу",
    overline: "ЗАМЕТКИ · ФАЙЛЫ · ХОЛСТ",
    title: "Всё важное.\nВ одном месте.",
    intro: "Записывай мысли, складывай рядом нужные файлы и собирай планы на холсте. Не придётся искать их по разным приложениям.",
    explore: "Открыть lnk67",
    projects: "Наши партнеры",
    aboutLabel: "ЗАЧЕМ lnk67",
    aboutTitle: "Работа редко помещается в одно приложение.",
    aboutText: "Сначала появляется заметка. К ней добавляется файл, ссылка или схема. lnk67 держит эти рабочие материалы рядом, чтобы не приходилось вспоминать, где именно ты оставил нужное.",
    toolsLabel: "ИНСТРУМЕНТЫ",
    toolsTitle: "Выбирай способ работы под задачу.",
    notes: "Заметки", notesText: "Для коротких записей, длинных текстов и всего, что пока рано раскладывать по папкам.", notesLink: "Открыть заметки",
    files: "Файлы", filesText: "Документы и изображения остаются под рукой, а не теряются среди вкладок и загрузок.", filesLink: "Посмотреть файлы",
    canvas: "Холст", canvasText: "Собери схему, свяжи фрагменты или набросай план. На холсте не нужно заранее выбирать структуру.", canvasLink: "Открыть холст",
    canvasLabel: "ХОЛСТ",
    canvasTitle: "Сначала разложи. Потом решай.",
    canvasSectionText: "Когда задача не складывается в линейный список, вынеси её на холст. Расставь заметки, добавь связи и посмотри на всё целиком.",
    powered: "Холст на базе Excalidraw", home: "Свободная рабочая область",
    ctaTitle: "Есть с чего начать.",
    ctaText: "Создай пространство и добавь туда первую заметку, файл или схему.",
    cta: "Создать пространство",
    principlesLabel: "ПОДХОД",
    principlesTitle: "Инструменты не должны задавать порядок за тебя.",
    simple: "Без лишних шагов", simpleText: "Открыл нужный инструмент и работаешь. Не нужно собирать процесс из десятка экранов.",
    connected: "Всё под рукой", connectedText: "Записи, документы и схемы находятся в одном рабочем пространстве.",
    freedom: "Своя структура", freedomText: "Решай сам, как группировать материалы и связывать их между собой.",
    footer: "Заметки, файлы и холст.", theme: "Тема", language: "Язык", light: "Светлая", dark: "Тёмная",
  },
  en: {
    features: "Tools", about: "About lnk67", signIn: "Sign in", start: "Get started",
    overline: "NOTES · FILES · CANVAS",
    title: "Keep the work.\nIn one place.",
    intro: "Write things down, keep useful files close and sketch out a plan on the canvas. No need to hunt across different apps.",
    explore: "Open lnk67",
    projects: "Our partners",
    aboutLabel: "WHY lnk67",
    aboutTitle: "Work rarely fits inside a single app.",
    aboutText: "A note turns into a file, a link or a diagram. lnk67 keeps those working materials close, so you spend less time remembering where you put things.",
    toolsLabel: "TOOLS",
    toolsTitle: "Pick the tool that fits the task.",
    notes: "Notes", notesText: "For quick thoughts, longer writing and everything that does not need a folder just yet.", notesLink: "Open notes",
    files: "Files", filesText: "Keep documents and images close instead of losing them among tabs and downloads.", filesLink: "Browse files",
    canvas: "Canvas", canvasText: "Sketch a diagram, connect fragments or map a plan. You do not need to decide on a structure first.", canvasLink: "Open canvas",
    canvasLabel: "CANVAS",
    canvasTitle: "Lay it out. Then make sense of it.",
    canvasSectionText: "When a problem will not fit into a list, move it onto the canvas. Place notes, draw connections and see the whole picture.",
    powered: "Canvas powered by Excalidraw", home: "An open working area",
    ctaTitle: "Start with what you have.",
    ctaText: "Create a space and add a first note, file or sketch.",
    cta: "Create a space",
    principlesLabel: "APPROACH",
    principlesTitle: "Your tools should not decide how you work.",
    simple: "Fewer steps", simpleText: "Open the tool you need and get to work. No process assembled from a dozen screens.",
    connected: "Close at hand", connectedText: "Notes, documents and diagrams live in the same workspace.",
    freedom: "Your structure", freedomText: "Choose how to group your material and connect one piece to another.",
    footer: "Notes, files and canvas.", theme: "Theme", language: "Language", light: "Light", dark: "Dark",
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
    const savedTheme = localStorage.getItem("lnk-theme") ?? localStorage.getItem("luno-theme");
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
    try { localStorage.setItem("lnk-theme", value); } catch (error) { console.warn("Could not save theme preference:", error); }
    localStorage.removeItem("luno-theme");
  }

  function changeLocale(value: Locale) {
    setLocale(value);
    document.documentElement.lang = value;
    try { localStorage.setItem("lnk-locale", value); } catch (error) { console.warn("Could not save locale preference:", error); }
  }

  return (
    <main className="lnk-home">
      <header className="lnk-header">
        <Link className="lnk-wordmark" href="/" aria-label="lnk67">lnk67<span>.</span></Link>
        <button className="lnk-menu-button" type="button" aria-label={menuOpen ? "Закрыть меню" : "Открыть меню"} onClick={() => setMenuOpen((value) => !value)}>{menuOpen ? <X /> : <Menu />}</button>
        <nav className={menuOpen ? "lnk-nav is-open" : "lnk-nav"}>
          <Link href="/features" onClick={() => setMenuOpen(false)}>{t.features}</Link>
          <a href="#about" onClick={() => setMenuOpen(false)}>{t.about}</a>
          <div className="lnk-controls">
            <div className="lnk-language" role="group" aria-label={t.language}>
              <button type="button" className={locale === "ru" ? "active" : ""} aria-pressed={locale === "ru"} onClick={() => changeLocale("ru")}>RU</button>
              <span aria-hidden="true">/</span>
              <button type="button" className={locale === "en" ? "active" : ""} aria-pressed={locale === "en"} onClick={() => changeLocale("en")}>EN</button>
            </div>
            <button className="lnk-theme-button" type="button" onClick={() => changeTheme(theme === "light" ? "dark" : "light")} aria-label={theme === "light" ? t.dark : t.light} title={theme === "light" ? t.dark : t.light}>
              {theme === "light" ? <Moon size={17} strokeWidth={1.6} /> : <Sun size={17} strokeWidth={1.6} />}
            </button>
            <Link className="lnk-signin" href="/login">{t.signIn}</Link>
            <Link className="lnk-header-cta" href="/signup">{t.start}<ArrowUpRight size={15} /></Link>
          </div>
        </nav>
      </header>

      <section className="lnk-hero">
        <div className="lnk-hero-content">
          <span className="lnk-overline" aria-hidden="true"></span>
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
            {partners.map((partner) => <b key={partner}>{partner}</b>)}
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
        <span className="lnk-label">lnk67</span>
        <h2>{t.ctaTitle}</h2>
        <p>{t.ctaText}</p>
        <Link className="lnk-button" href="/signup">{t.cta}<ArrowUpRight size={16} /></Link>
      </section>

      <footer className="lnk-footer">
        <Link className="lnk-wordmark" href="/">lnk67<span>.</span></Link>
        <span>{t.footer}</span>
        <Link href="/features">{t.features}<ArrowUpRight size={14} /></Link>
      </footer>
    </main>
  );
}
