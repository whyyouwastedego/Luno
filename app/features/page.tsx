"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Moon, Sun, Menu, X } from "lucide-react";

const items = [
  { title: "Бесконечный холст", text: "Размещай идеи, заметки и материалы свободно — без ограничений готовым шаблоном." },
  { title: "Связи между идеями", text: "Соединяй элементы прямо на доске и сохраняй ход мысли, даже если проект разрастается." },
  { title: "Заметки рядом с работой", text: "Фиксируй наблюдения и решения там, где они появились, с исходным контекстом под рукой." },
  { title: "Файлы в одном месте", text: "Храни материалы проекта рядом с доской и заметками, чтобы не искать их по разным сервисам." },
  { title: "История изменений", text: "Возвращайся к предыдущим версиям заметки и восстанавливай нужную." },
  { title: "Папки и избранное", text: "Собирай заметки по темам и закрепляй то, к чему нужно быстро вернуться." },
];

export default function FeaturesPage() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    const legacyTheme = window.localStorage.getItem("luno-theme");
    const saved = window.localStorage.getItem("lnk-theme") ?? legacyTheme;
    if (legacyTheme) window.localStorage.removeItem("luno-theme");
    const initial = saved === "dark" ? "dark" : "light";
    setTheme(initial);
    document.documentElement.dataset.theme = initial;
  }, []);
  function toggleTheme() {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try { window.localStorage.setItem("lnk-theme", next); } catch (error) { console.warn("Could not save theme preference:", error); }
    window.localStorage.removeItem("luno-theme");
  }
  return (
    <main className="features-page">
      <header className="topbar features-topbar">
        <div className="brand-group">
          <a className="brand" href="/" aria-label="lnk — главная"><span className="lnk-wordmark">lnk</span></a>
          <button className="theme-toggle" onClick={toggleTheme} aria-label="Переключить тему">{theme === "light" ? <Moon size={16} /> : <Sun size={16} />}</button>
          <button className="features-menu-toggle" type="button" aria-label={menuOpen ? "Закрыть меню" : "Открыть меню"} aria-expanded={menuOpen} aria-controls="features-navigation" onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? <X size={18} /> : <Menu size={18} />}</button>
        </div>
        <nav id="features-navigation" className={"desktop-nav features-nav" + (menuOpen ? " is-open" : "")} aria-label="Навигация" onClick={() => setMenuOpen(false)}>
          <a className="active" href="/features">Возможности</a><a href="/features#start">Начать</a><a href="mailto:hello@luno.space">Обратная связь</a><a href="/login">Войти</a><a className="nav-cta" href="/signup">Начать бесплатно</a>
        </nav>
      </header>

      <section className="features-intro">
        <div className="features-intro-copy">
          <span className="features-eyebrow">ВОЗМОЖНОСТИ</span>
          <h1>Всё для проекта</h1>
          <p>Доска, заметки и файлы — в одном рабочем пространстве.</p>
        </div>
      </section>

      <section className="features-overview">
        <div className="features-heading">
          <div><span className="section-kicker">ИНСТРУМЕНТЫ</span><h2>Одна доска.<br />Все материалы.</h2></div>
          <p>Собери материалы и ход работы в одном месте. Начни с доски, а заметки и файлы добавляй по мере необходимости.</p>
        </div>
        <div className="features-grid">
          {items.map((item) => <article className="feature-row" key={item.title}>
            <h3>{item.title}</h3><p>{item.text}</p>
          </article>)}
        </div>
      </section>

      <section className="features-team" id="start">
        <div className="team-copy"><span className="section-kicker">НАЧНИ С ДОСКИ</span><h2>Собери всё<br />в одном месте.</h2><p>Создай пространство, а заметки и файлы добавляй по мере работы.</p><a className="primary-button" href="/signup">Создать пространство <ArrowRight size={15} /></a></div>
      </section>
      <footer className="features-footer"><a className="brand" href="/" aria-label="lnk — главная"><span className="lnk-wordmark">lnk</span></a><a href="/">На главную <ArrowRight size={14} /></a></footer>
    </main>
  );
}
