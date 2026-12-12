"use client";

import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, Moon, Sun, Network, Users, PencilLine, Layers3, Share2, GitBranch, Menu, X } from "lucide-react";

const items = [
  { n: "01", icon: Network, title: "Бесконечный холст", tag: "Пространство без рамок", text: "Свободное пространство, где можно разложить идеи, заметки и материалы так, как удобно именно тебе.", visual: "canvas" },
  { n: "02", icon: GitBranch, title: "Связи между идеями", tag: "От мысли к системе", text: "Соединяй элементы, выстраивай логику и замечай взаимосвязи, которые раньше терялись в потоке мыслей.", visual: "network" },
  { n: "03", icon: Users, title: "Работа вместе", tag: "Командный процесс", text: "Обсуждай идеи и собирай общую картину с командой — в одном общем пространстве.", visual: "people" },
  { n: "04", icon: PencilLine, title: "Мысли и заметки", tag: "Ничего не теряется", text: "Фиксируй важное рядом с контекстом: короткие наблюдения, большие идеи и промежуточные выводы.", visual: "notes" },
  { n: "05", icon: Layers3, title: "Порядок в хаосе", tag: "Ясность вместо хаоса", text: "Группируй материалы, создавай понятную структуру и превращай разрозненные фрагменты в цельную картину.", visual: "layers" },
  { n: "06", icon: Share2, title: "Общее пространство", tag: "Общий контекст", text: "Собирай рабочие материалы в одном месте, чтобы команда видела общую картину и двигалась в одном направлении.", visual: "flow" },
];

export default function FeaturesPage() {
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
    <main className="features-page">
      <header className="topbar features-topbar">
        <div className="brand-group">
          <a className="brand" href="/"><span className="brand-name">Luno</span><span className="brand-caption">пространство для идей</span></a>
          <button className="theme-toggle" onClick={toggleTheme} aria-label="Переключить тему">{theme === "light" ? <Moon size={16} /> : <Sun size={16} />}</button>
          <button className="features-menu-toggle" type="button" aria-label={menuOpen ? "Закрыть меню" : "Открыть меню"} aria-expanded={menuOpen} aria-controls="features-navigation" onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? <X size={18} /> : <Menu size={18} />}</button>
        </div>
        <nav id="features-navigation" className={"desktop-nav features-nav" + (menuOpen ? " is-open" : "")} aria-label="Навигация" onClick={() => setMenuOpen(false)}>
          <a className="active" href="/features">Возможности</a><a href="/features#teams">Для команд</a><a href="mailto:hello@luno.space">Обратная связь</a><a href="/login">Войти</a><a className="nav-cta" href="/signup">Начать бесплатно</a>
        </nav>
      </header>

      <section className="features-intro">
        <div className="features-intro-copy">
          <span className="features-eyebrow"><i /> ВОЗМОЖНОСТИ LUNO</span>
          <h1>Всё начинается<br />с <span className="gradient-word">одной идеи.</span></h1>
          <p>Пространство, в котором мысли обретают форму, связи становятся видимыми, а совместная работа — понятнее.</p>
        </div>
        <div className="features-intro-art" aria-hidden="true">
          <div className="intro-halo" /><div className="intro-orbit" /><div className="intro-core"><Layers3 size={48} strokeWidth={1.1} /></div>
          <i className="intro-node node-one" /><i className="intro-node node-two" /><i className="intro-node node-three" />
        </div>
      </section>

      <section className="features-overview">
        <div className="features-heading">
          <div><span className="section-kicker">ОДНО ПРОСТРАНСТВО — МНОГО ВОЗМОЖНОСТЕЙ</span><h2>Работай с идеями<br />по-своему.</h2></div>
          <p>Не нужно переключаться между десятками инструментов, чтобы увидеть целое. Собирай свой процесс в Luno.</p>
        </div>
        <div className="features-grid">
          {items.map((item) => {
            const Icon = item.icon;
            return <article className={"feature-card feature-" + item.visual} key={item.n}>
              <div className="feature-top"><Icon size={20} strokeWidth={1.5} /></div>
              <div className={"feature-visual " + item.visual} aria-hidden="true">
                <i /><i /><i /><b />
              </div>
              <div className="feature-copy"><span>{item.tag}</span><h3>{item.title}</h3><p>{item.text}</p></div>
              <ArrowUpRight className="feature-arrow" size={18} />
            </article>;
          })}
        </div>
      </section>

      <section className="features-team" id="teams">
        <div className="team-orbit" aria-hidden="true"><i /><i /><i /><b /></div>
        <div className="team-copy"><span className="section-kicker">ВМЕСТЕ — ЗНАЧИТ БОЛЬШЕ</span><h2>Общая идея.<br /><span className="gradient-word">Общее движение.</span></h2><p>Когда у команды есть общее пространство, проще делиться контекстом, обсуждать решения и двигаться от замысла к результату.</p><a className="primary-button" href="/signup">Создать пространство <ArrowUpRight size={15} /></a></div>
      </section>
      <footer className="features-footer"><a className="brand" href="/"><span className="brand-name">Luno</span><span className="brand-caption">пространство для идей</span></a><span>A space for everything</span><a href="/">На главную <ArrowRight size={14} /></a></footer>
    </main>
  );
}
