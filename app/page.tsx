"use client";

import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, Menu, Moon, Sun, X } from "lucide-react";

const teams = ["6–7 corp", "Wikiteku", "LOXA AI", "TheDoubles", "LOXA RPG"];
const mobileTeams = ["NORTHSTAR", "forma", "WAVE / CO", "KITE", "ATLAS"];

export default function Home() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem("luno-theme");
    const initial = saved === "dark" || saved === "light"
      ? saved
      : window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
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
        <a className="brand" href="#" aria-label="Luno — главная">
          <span className="brand-name">Luno</span>
          <span className="brand-caption">пространство для идей</span>
        </a>
        <nav className={`desktop-nav ${menuOpen ? "is-open" : ""}`} aria-label="Главная навигация">
          <a href="#possibilities" onClick={() => setMenuOpen(false)}>Возможности</a>
          <a href="#teams" onClick={() => setMenuOpen(false)}>Для команд</a>
          <a href="mailto:hello@luno.space" onClick={() => setMenuOpen(false)}>Обратная связь</a>
          <a href="#login" onClick={() => setMenuOpen(false)}>Войти</a>
          <a className="nav-cta" href="#create" onClick={() => setMenuOpen(false)}>Начать бесплатно</a>
        </nav>
        <div className="topbar-actions">
          <button className="theme-toggle" onClick={toggleTheme} aria-label={theme === "light" ? "Включить тёмную тему" : "Включить светлую тему"}>
            {theme === "light" ? <Moon size={16} strokeWidth={1.8} /> : <Sun size={16} strokeWidth={1.8} />}
          </button>
          <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? "Закрыть меню" : "Открыть меню"}>
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </header>

      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <span className="eyebrow-line" />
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
            <a className="primary-button" href="#create" id="create">Создать пространство <ArrowUpRight size={15} /></a>
            <a className="login-link" href="#login" id="login">Уже есть аккаунт? Войти <ArrowRight size={14} /></a>
            <span className="microcopy">Бесплатно · Начни за минуту</span>
          </div>
        </div>

        <div className="hero-art" aria-hidden="true">
          <div className="art-glow" />
          <div className="art-prism prism-one" />
          <div className="art-prism prism-two" />
          <div className="orbit orbit-back" />
          <div className="orbit orbit-front" />
          <div className="glass-core"><span className="core-shine" /></div>
          <div className="glass-orb orb-small orb-top" />
          <div className="glass-orb orb-small orb-bottom" />
        </div>

        <section className="manifesto" id="possibilities" aria-label="О Luno">
          <span>A space for everything</span>
          <span className="manifesto-dot" aria-hidden="true" />
          <span>A home for every idea</span>
        </section>
      </section>

      <section className="trust-strip" id="teams">
        <p className="trust-caption"><span className="desktop-trust-caption">Нам доверяют команды из разных сфер</span><span className="mobile-trust-caption">Нам доверяют</span></p>
        <div className="trust-rule" />
        <div className="team-list desktop-team-list">
          {teams.map((team) => <span className="team-wordmark" key={team}>{team}</span>)}
        </div>
        <div className="team-list mobile-team-list">
          {mobileTeams.map((team) => <span className="team-wordmark" key={team}>{team}</span>)}
        </div>
      </section>

      <footer className="footer">
        <span>© {new Date().getFullYear()} Luno</span>
        <span>Make space for ideas.</span>
      </footer>
    </main>
  );
}
