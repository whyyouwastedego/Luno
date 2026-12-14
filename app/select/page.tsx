"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "../../lib/supabase/client";

export default function SelectPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem("lnk-theme") ?? window.localStorage.getItem("luno-theme");
    if (saved) { try { window.localStorage.setItem("lnk-theme", saved); } catch (error) { console.warn("Could not migrate theme preference:", error); } }
    window.localStorage.removeItem("luno-theme");
    document.documentElement.dataset.theme = saved === "dark" ? "dark" : "light";

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      router.replace("/login?next=/select");
      return;
    }

    let active = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error || !data.session) {
        router.replace("/login?next=/select");
        return;
      }
      setAuthorized(true);
    });

    return () => { active = false; };
  }, [router]);

  if (!authorized) {
    return <main className="select-loading" aria-label="Загрузка"><span /></main>;
  }

  return (
    <main className="select-page">
      <header className="select-header">
        <Link className="select-brand lnk-wordmark" href="/" aria-label="lnk67 — главная">lnk67</Link>
        <span className="select-header-caption">пространство для идей</span>
        <Link className="select-back" href="/">
          <ArrowLeft size={16} strokeWidth={1.7} />
          <span>Назад</span>
        </Link>
      </header>

      <section className="select-content" aria-label="Выбор раздела">
        <div className="select-main">
          <div className="select-intro">
            <span className="section-kicker">РАБОЧЕЕ ПРОСТРАНСТВО</span>
            <h1>Куда продолжим?</h1>
            <p>Выбери раздел. Все они работают с одним аккаунтом.</p>
          </div>
          <div className="select-destinations">
            <Link className="select-destination" href="/board">
              <span className="select-destination-copy"><strong>Доска</strong><small>Свободный холст для идей и планов</small></span><ArrowRight size={19} />
            </Link>
            <Link className="select-destination" href="/files">
              <span className="select-destination-copy"><strong>Файлы</strong><small>Материалы и документы проекта</small></span><ArrowRight size={19} />
            </Link>
            <Link className="select-destination" href="/notes">
              <span className="select-destination-copy"><strong>Заметки</strong><small>Текстовые записи и быстрые мысли</small></span><ArrowRight size={19} />
            </Link>
          </div>
        </div>
      </section>

      <footer className="select-footer">
        <a href="mailto:hello@luno.space">Обратная связь</a>
        <span className="select-footer-rule" />
      </footer>
    </main>
  );
}
