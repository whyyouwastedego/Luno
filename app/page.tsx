"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Menu, Moon, Sun, X } from "lucide-react";

export default function Home() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem("luno-theme");
    const initial = saved === "dark" ? "dark" : "light";
    setTheme(initial);
    document.documentElement.dataset.theme = initial;
  }, []);

  function toggleTheme() {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem("luno-theme", next);
  }

  return (
    <main className="home-editorial">
      <header className="topbar home-topbar">
        <div className="brand-group">
          <Link className="brand" href="/" aria-label="Léron — главная">
            <span className="luno-wordmark">léron</span>
          </Link>
          <button className="theme-toggle" onClick={toggleTheme} aria-label={theme === "light" ? "Включить тёмную тему" : "Включить светлую тему"}>
            {theme === "light" ? <Moon size={16} strokeWidth={1.8} /> : <Sun size={16} strokeWidth={1.8} />}
          </button>
          <button className="home-menu-toggle" type="button" aria-label={menuOpen ? "Закрыть меню" : "Открыть меню"} aria-expanded={menuOpen} aria-controls="home-navigation" onClick={() => setMenuOpen((open) => !open)}>
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
        <nav id="home-navigation" className={"desktop-nav home-nav" + (menuOpen ? " is-open" : "")} aria-label="Главная навигация" onClick={() => setMenuOpen(false)}>
          <Link href="/features">Возможности</Link>
          <a href="#manifesto">О Léron</a>
          <a href="mailto:hello@luno.space">Обратная связь</a>
          <Link href="/login">Войти</Link>
          <Link className="nav-cta" href="/signup">Начать бесплатно</Link>
        </nav>
      </header>

      <section className="home-intro" aria-labelledby="home-title">
        <div className="home-intro-copy">
          <span className="features-eyebrow">ПРОСТРАНСТВО ДЛЯ ИДЕЙ</span>
          <h1 id="home-title">Думай шире.<br /><span>Создавай вместе.</span></h1>
          <p>Идеи становятся яснее, когда их можно увидеть.<br className="home-desktop-break" /> Собирай мысли, связывай их и превращай в планы —<br className="home-desktop-break" /> на одном бесконечном холсте.</p>
          <div className="home-actions">
            <Link className="primary-button" href="/signup" id="create">Создать пространство <ArrowUpRight size={15} /></Link>
            <Link className="home-login-link" href="/login" id="login">Уже есть аккаунт? Войти <ArrowRight size={14} /></Link>
            <span>Бесплатно · Начни за минуту</span>
          </div>
        </div>
      </section>

      <section className="home-manifesto" id="manifesto" aria-label="О Léron">
        <div className="home-manifesto-heading">
          <span className="section-kicker">ОДНО ПРОСТРАНСТВО</span>
          <h2>A space for everything<span className="home-manifesto-dot" />A home for every idea</h2>
        </div>
        <p>Доска, заметки и файлы — в одном рабочем пространстве.</p>
      </section>

      <section className="home-trust" aria-label="Команды, которые доверяют Léron">
        <p>В хорошей компании</p>
        <div className="home-trust-list">
          <span>6-7 corp</span><span>LOXA AI</span><span>Wikiteku</span><span>LOXA RPG</span><span>TheDoubles</span>
        </div>
      </section>

      <footer className="home-footer">
        <Link className="brand" href="/" aria-label="Léron — главная"><span className="luno-wordmark">léron</span></Link>
        <small>Canvas powered by Excalidraw</small>
        <Link href="/features">Возможности <ArrowRight size={14} /></Link>
      </footer>
    </main>
  );
}
