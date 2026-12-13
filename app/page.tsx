"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Menu, Moon, Sun, X } from "lucide-react";
import "./homepage.css";

type Theme = "light" | "dark";
type Locale = "ru" | "en";

const copy = {
  ru: {
    navFeatures: "Возможности", navAbout: "О LNK", signIn: "Войти", start: "Начать работу",
    eyebrow: "ЕДИНОЕ ПРОСТРАНСТВО ДЛЯ ТВОИХ ИДЕЙ",
    titleA: "Всё необходимое.", titleB: "В одном пространстве.",
    intro: "Твои мысли, заметки, файлы и идеи. Всё связано в одном месте.",
    explore: "Исследовать LNK", free: "Начни создавать своё пространство",
    trust: "ПРОЕКТЫ И КОМАНДЫ",
    philosophyKicker: "ОДНО ПРОСТРАНСТВО — БОЛЬШЕ ВОЗМОЖНОСТЕЙ",
    philosophyA: "Меньше переключений.", philosophyB: "Больше творчества.",
    philosophy: "LNK объединяет инструменты для работы и творчества, чтобы ты мог сосредоточиться на главном, а не на поиске нужного приложения.",
    featuresKicker: "ТВОЁ ПРОСТРАНСТВО",
    featuresTitle: "Всё на своих местах.",
    featuresIntro: "Собери свой рабочий процесс в одном пространстве. Используй каждый инструмент отдельно или вместе.",
    notes: "Заметки", notesDesc: "Записывай мысли, сохраняй наблюдения и возвращайся к важному в любой момент.",
    files: "Файлы", filesDesc: "Храни документы и материалы рядом с идеями, к которым они относятся.",
    canvas: "Canvas", canvasDesc: "Свободный холст для схем, связей, планов и совместного исследования.",
    workspaces: "Рабочие пространства", workspacesDesc: "Организуй проекты и держи весь контекст под рукой.",
    openNotes: "Открыть заметки", openFiles: "Открыть файлы", openCanvas: "Открыть Canvas", exploreFeatures: "Все возможности",
    canvasKicker: "БЕСКОНЕЧНЫЙ ХОЛСТ",
    canvasTitle: "Пространство для любых идей.",
    canvasShowcaseDesc: "Превращай разрозненные мысли в ясную картину. Размещай элементы, соединяй их и находи новые взаимосвязи.",
    canvasPowered: "Canvas powered by Excalidraw", canvasHome: "Дом для каждой идеи",
    ctaTitleA: "Освободи место", ctaTitleB: "для идей.",
    ctaDesc: "Всё начинается с мысли. Найди для неё своё пространство.",
    footerFeatures: "Возможности", footerCopyright: "Твоё пространство для идей.",
    light: "Светлая", dark: "Тёмная", themeLabel: "Тема", languageLabel: "Язык",
    scroll: "ПРОКРУТИ ВНИЗ", canvasNote: "СОБИРАЙ · СВЯЗЫВАЙ · СОЗДАВАЙ",
  },
  en: {
    navFeatures: "Features", navAbout: "About LNK", signIn: "Sign in", start: "Get started",
    eyebrow: "ONE SPACE FOR ALL YOUR IDEAS",
    titleA: "Everything you need.", titleB: "In one space.",
    intro: "Your thoughts, notes, files and ideas. All connected in one place.",
    explore: "Explore LNK", free: "Start building your space",
    trust: "PROJECTS AND TEAMS",
    philosophyKicker: "ONE SPACE — MORE POSSIBILITIES",
    philosophyA: "Less switching.", philosophyB: "More creating.",
    philosophy: "LNK brings your tools for work and creativity together, so you can focus on what matters instead of searching for the right app.",
    featuresKicker: "YOUR SPACE",
    featuresTitle: "Everything in its place.",
    featuresIntro: "Bring your workflow together in one space. Use each tool on its own or combine them.",
    notes: "Notes", notesDesc: "Capture thoughts, save observations and return to what matters whenever you need.",
    files: "Files", filesDesc: "Keep documents and materials close to the ideas they belong to.",
    canvas: "Canvas", canvasDesc: "An open canvas for diagrams, connections, plans and collaborative exploration.",
    workspaces: "Workspaces", workspacesDesc: "Organize projects and keep all their context close at hand.",
    openNotes: "Open notes", openFiles: "Open files", openCanvas: "Open Canvas", exploreFeatures: "Explore all features",
    canvasKicker: "INFINITE CANVAS",
    canvasTitle: "Space for every possibility.",
    canvasShowcaseDesc: "Turn scattered thoughts into a clear picture. Arrange elements, connect them and discover new relationships.",
    canvasPowered: "Canvas powered by Excalidraw", canvasHome: "A home for every idea",
    ctaTitleA: "Make room", ctaTitleB: "for ideas.",
    ctaDesc: "Everything starts with a thought. Give yours a place.",
    footerFeatures: "Features", footerCopyright: "Your space for ideas.",
    light: "Light", dark: "Dark", themeLabel: "Theme", languageLabel: "Language",
    scroll: "SCROLL TO EXPLORE", canvasNote: "COLLECT · CONNECT · CREATE",
  },
} as const;

const partners = ["6-7 corp", "LOXA AI", "Wikiteku", "LOXA RPG", "TheDoubles"];

function Waves() {
  return (
    <div className="lnk-waves" aria-hidden="true">
      <svg viewBox="0 0 1600 330" preserveAspectRatio="none">
        <path className="wave wave-back" d="M0 128 C220 42 360 236 590 158 C820 80 950 36 1160 118 C1360 196 1460 160 1600 92 L1600 330 L0 330Z" />
        <path className="wave wave-mid" d="M0 178 C220 104 360 270 610 204 C850 140 990 92 1190 164 C1370 228 1490 214 1600 156 L1600 330 L0 330Z" />
        <path className="wave wave-front" d="M0 226 C220 168 390 302 650 246 C900 194 1050 156 1250 218 C1410 268 1510 258 1600 220 L1600 330 L0 330Z" />
        <g className="contours" fill="none">
          <path d="M-40 118 C190 30 380 230 610 150 S980 28 1190 112 S1480 174 1640 82" />
          <path d="M-40 142 C190 54 380 254 610 174 S980 52 1190 136 S1480 198 1640 106" />
          <path d="M-40 166 C190 78 380 278 610 198 S980 76 1190 160 S1480 222 1640 130" />
        </g>
      </svg>
    </div>
  );
}

function CanvasArtwork({ dark }: { dark: boolean }) {
  return (
    <div className={"lnk-canvas-art" + (dark ? " canvas-dark" : "")} aria-label="Пример бесконечного холста">
      <div className="canvas-art-top"><span className="canvas-art-dot" /><span>Исследование идеи</span><span className="canvas-art-meta">WORKSPACE / 01</span></div>
      <div className="canvas-art-grid">
        <span className="canvas-connector connector-one" /><span className="canvas-connector connector-two" /><span className="canvas-connector connector-three" />
        <div className="canvas-node node-a"><small>НАБЛЮДЕНИЕ</small><strong>Первая идея</strong><span>Точка, с которой всё начинается</span></div>
        <div className="canvas-node node-b"><small>СВЯЗЬ</small><strong>Новый контекст</strong><span>Что объединяет эти мысли?</span></div>
        <div className="canvas-node node-c"><small>СЛЕДУЮЩИЙ ШАГ</small><strong>Собрать картину</strong><span>Проверить и дополнить</span></div>
        <div className="canvas-center-mark">lnk<span>.</span></div>
      </div>
      <div className="canvas-art-bottom"><span>∞ БЕСКОНЕЧНОЕ ПРОСТРАНСТВО</span><span>100%</span></div>
    </div>
  );
}

export default function Home() {
  const [theme, setTheme] = useState<Theme>("light");
  const [locale, setLocale] = useState<Locale>("ru");
  const [menuOpen, setMenuOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const t = copy[locale];

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("luno-theme");
    const initialTheme: Theme = savedTheme === "dark" ? "dark" : savedTheme === "light" ? "light" : window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    const savedLocale = window.localStorage.getItem("lnk-locale");
    const initialLocale: Locale = savedLocale === "en" ? "en" : "ru";
    setTheme(initialTheme);
    setLocale(initialLocale);
    document.documentElement.dataset.theme = initialTheme;
    document.documentElement.lang = initialLocale;
    setReady(true);
  }, []);

  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>(".lnk-reveal"));
    if (!("IntersectionObserver" in window)) {
      nodes.forEach((node) => node.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.14, rootMargin: "0px 0px -5% 0px" });
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  function changeTheme(next: Theme) {
    setTheme(next);
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem("luno-theme", next);
  }

  function changeLocale(next: Locale) {
    setLocale(next);
    document.documentElement.lang = next;
    window.localStorage.setItem("lnk-locale", next);
  }

  return (
    <main className="lnk-home">
      <header className="lnk-header">
        <Link className="lnk-wordmark" href="/" aria-label="LNK — главная">lnk<span>.</span></Link>
        <button className="lnk-mobile-menu" type="button" aria-label={menuOpen ? "Закрыть меню" : "Открыть меню"} onClick={() => setMenuOpen((value) => !value)}>{menuOpen ? <X /> : <Menu />}</button>
        <nav className={"lnk-nav" + (menuOpen ? " nav-open" : "")} aria-label="Главная навигация">
          <Link href="/features" onClick={() => setMenuOpen(false)}>{t.navFeatures}</Link>
          <a href="#about" onClick={() => setMenuOpen(false)}>{t.navAbout}</a>
          <div className="lnk-nav-controls">
            <div className="lnk-segment" role="group" aria-label={t.languageLabel}>
              <button type="button" className={locale === "ru" ? "active" : ""} onClick={() => changeLocale("ru")}>RU</button>
              <button type="button" className={locale === "en" ? "active" : ""} onClick={() => changeLocale("en")}>EN</button>
            </div>
            <div className="lnk-segment theme-segment" role="group" aria-label={t.themeLabel}>
              <button type="button" className={theme === "light" ? "active" : ""} onClick={() => changeTheme("light")} aria-label={t.light}><Sun size={14} /><span>{t.light}</span></button>
              <button type="button" className={theme === "dark" ? "active" : ""} onClick={() => changeTheme("dark")} aria-label={t.dark}><Moon size={14} /><span>{t.dark}</span></button>
            </div>
            <Link className="lnk-login" href="/login">{t.signIn}</Link>
            <Link className="lnk-start" href="/signup">{t.start}<ArrowUpRight size={15} /></Link>
          </div>
        </nav>
      </header>

      <section className="lnk-hero" aria-labelledby="lnk-title">
        <div className="lnk-hero-copy">
          <span className="lnk-eyebrow"><i />{t.eyebrow}</span>
          <h1 id="lnk-title"><span>{t.titleA}</span><span>{t.titleB}</span></h1>
          <p>{t.intro}</p>
          <div className="lnk-hero-actions">
            <Link className="lnk-button-primary" href="/signup">{t.explore}<ArrowUpRight size={16} /></Link>
            <span>{t.free}</span>
          </div>
        </div>
        <a className="lnk-scroll-cue" href="#about"><span>{t.scroll}</span><ArrowDownRight size={15} /></a>
        <Waves />
      </section>

      <section className="lnk-trust" aria-label={t.trust}>
        <p>{t.trust}</p>
        <div className="lnk-marquee"><div className="lnk-marquee-track">
          {[0, 1].map((copyIndex) => <div className="lnk-marquee-group" key={copyIndex} aria-hidden={copyIndex === 1}>{partners.map((partner) => <span key={partner}>{partner}</span>)}</div>)}
        </div></div>
      </section>

      <section className="lnk-philosophy lnk-reveal" id="about">
        <div className="lnk-section-index">01 / {t.philosophyKicker}</div>
        <div className="lnk-philosophy-content">
          <h2><span>{t.philosophyA}</span><em>{t.philosophyB}</em></h2>
          <p>{t.philosophy}</p>
        </div>
      </section>

      <section className="lnk-features" id="features">
        <div className="lnk-section-heading lnk-reveal">
          <div><span className="lnk-section-index">02 / {t.featuresKicker}</span><h2>{t.featuresTitle}</h2></div>
          <p>{t.featuresIntro}</p>
        </div>
        <div className="lnk-feature-list">
          <article className="lnk-feature-row lnk-reveal"><div className="lnk-feature-number">01</div><div><h3>{t.notes}</h3><p>{t.notesDesc}</p><Link href="/notes">{t.openNotes}<ArrowUpRight size={14} /></Link></div><span className="lnk-feature-glyph glyph-notes">Aa</span></article>
          <article className="lnk-feature-row lnk-reveal"><div className="lnk-feature-number">02</div><div><h3>{t.files}</h3><p>{t.filesDesc}</p><Link href="/files">{t.openFiles}<ArrowUpRight size={14} /></Link></div><span className="lnk-feature-glyph glyph-files">↗</span></article>
          <article className="lnk-feature-row lnk-reveal"><div className="lnk-feature-number">03</div><div><h3>{t.canvas}</h3><p>{t.canvasDesc}</p><Link href="/board">{t.openCanvas}<ArrowUpRight size={14} /></Link></div><span className="lnk-feature-glyph glyph-canvas">⌘</span></article>
          <article className="lnk-feature-row lnk-reveal"><div className="lnk-feature-number">04</div><div><h3>{t.workspaces}</h3><p>{t.workspacesDesc}</p><Link href="/select">{t.exploreFeatures}<ArrowUpRight size={14} /></Link></div><span className="lnk-feature-glyph glyph-workspaces">▦</span></article>
        </div>
      </section>

      <section className="lnk-canvas-section">
        <div className="lnk-canvas-copy lnk-reveal">
          <span className="lnk-section-index">03 / {t.canvasKicker}</span>
          <h2>{t.canvasTitle}</h2>
          <p>{t.canvasShowcaseDesc}</p>
          <div className="lnk-canvas-caption"><span>{t.canvasPowered}</span><span>{t.canvasHome}</span></div>
        </div>
        <div className="lnk-canvas-visual lnk-reveal"><CanvasArtwork dark={theme === "dark"} /><span className="lnk-canvas-note">{t.canvasNote}</span></div>
      </section>

      <section className="lnk-final-cta lnk-reveal">
        <span className="lnk-section-index">04 / LNK</span>
        <h2>{t.ctaTitleA}<br /><em>{t.ctaTitleB}</em></h2>
        <p>{t.ctaDesc}</p>
        <Link className="lnk-button-primary" href="/signup">{t.start}<ArrowUpRight size={16} /></Link>
      </section>

      <footer className="lnk-footer">
        <Link className="lnk-wordmark" href="/">lnk<span>.</span></Link>
        <small>{t.footerCopyright}</small>
        <Link href="/features">{t.footerFeatures}<ArrowRight size={14} /></Link>
      </footer>
    </main>
  );
}
