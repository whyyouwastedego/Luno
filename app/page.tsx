"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Menu, Moon, Sun, X } from "lucide-react";

function LunoMark() {
  return <svg className="luno-mark" viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <path d="M20 3.5 36.5 20 20 36.5 3.5 20 20 3.5Z" stroke="currentColor" strokeWidth="1.5"/>
    <path d="M20 10.5 29.5 20 20 29.5 10.5 20 20 10.5Z" fill="currentColor"/>
    <circle cx="20" cy="20" r="3" fill="var(--page)"/>
  </svg>;
}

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
    <main className="site-shell">
      <header className="topbar">
        <div className="brand-group">
          <Link className="brand" href="/" aria-label="Luno — главная">
            <LunoMark /><span className="brand-name">Luno</span>
            <span className="brand-caption">пространство для идей</span>
          </Link>
          <button className="theme-toggle" onClick={toggleTheme} aria-label={theme === "light" ? "Включить тёмную тему" : "Включить светлую тему"}>
            {theme === "light" ? <Moon size={16} strokeWidth={1.8} /> : <Sun size={16} strokeWidth={1.8} />}
          </button>
        </div>
        <nav className={`desktop-nav ${menuOpen ? "is-open" : ""}`} aria-label="Главная навигация">
          <a href="/features" onClick={() => setMenuOpen(false)}>Возможности</a>
          <a href="#manifesto" onClick={() => setMenuOpen(false)}>О Luno</a>
          <a href="mailto:hello@luno.space" onClick={() => setMenuOpen(false)}>Обратная связь</a>
          <Link href="/login" onClick={() => setMenuOpen(false)}>Войти</Link>
          <Link className="nav-cta" href="/signup" onClick={() => setMenuOpen(false)}>Начать бесплатно</Link>
        </nav>
        <div className="topbar-actions">
          <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? "Закрыть меню" : "Открыть меню"}>
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </header>

      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <span className="eyebrow-line"><span /> YOUR SPACE TO THINK</span>
          <h1 id="hero-title">
            <span className="headline-first">Думай шире<span className="mobile-period">.</span></span>
            <span className="headline-second"><span className="gradient-word">Создавай</span><span className="together-word"> вместе<span className="mobile-period">.</span></span></span>
          </h1>
          <p className="hero-description">
            Идеи становятся яснее, когда их можно увидеть.<br />
            Собирай мысли, связывай их и превращай в планы —<br className="desktop-break" />
            на одном бесконечном холсте.
          </p>
          <div className="hero-actions">
            <Link className="primary-button" href="/signup" id="create">Создать пространство <ArrowUpRight size={15} /></Link>
            <Link className="login-link" href="/login" id="login">Уже есть аккаунт? Войти <ArrowRight size={14} /></Link>
            <span className="microcopy">Бесплатно · Начни за минуту</span>
          </div>
        </div>

        <div className="hero-art" aria-hidden="true">
          <div className="art-glow" />
          <div className="art-prism prism-one" />
          <div className="art-prism prism-two" />
          <div className="orbit orbit-back" />
          <div className="orbit orbit-front" />
          <div className="glass-core"><span className="core-shine" /><LunoMark /></div>
          <div className="glass-orb orb-small orb-top" />
          <div className="glass-orb orb-small orb-bottom" />
          <span className="art-coordinate coordinate-one">01 / COLLECT</span>
          <span className="art-coordinate coordinate-two">IDEAS IN ORBIT</span>
        </div>

        <section className="trust-strip" aria-label="Команды, которые доверяют Luno">
          <p>В хорошей компании</p>
          <div className="trust-marquee">
            <div className="trust-track">
              <div className="trust-group">
                <span>6-7 corp</span><span>LOXA AI</span><span>Wikiteku</span><span>LOXA RPG</span><span>TheDoubles</span>
              </div>
              <div className="trust-group" aria-hidden="true">
                <span>6-7 corp</span><span>LOXA AI</span><span>Wikiteku</span><span>LOXA RPG</span><span>TheDoubles</span>
              </div>
            </div>
          </div>
        </section>

        <section className="manifesto" id="manifesto" aria-label="О Luno">
          <span>A space for everything</span>
          <span className="manifesto-dot" aria-hidden="true" />
          <span>A home for every idea</span>
        </section>
        <small className="canvas-attribution">Canvas powered by Excalidraw</small>
      </section>
    </main>
  );
}
