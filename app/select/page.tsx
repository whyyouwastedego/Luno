"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "../../lib/supabase/client";

export default function SelectPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem("luno-theme");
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
        <Link className="select-brand" href="/" aria-label="Luno — главная">Luno</Link>
        <span className="select-header-caption">пространство для идей</span>
        <Link className="select-back" href="/">
          <ArrowLeft size={16} strokeWidth={1.7} />
          <span>Назад</span>
        </Link>
      </header>

      <section className="select-content" aria-label="Выбор раздела">
        <div className="select-cards">
          <Link className="select-card select-card-board" href="/board">
            <div className="select-card-visual select-board-visual" aria-hidden="true">
              <div className="select-board-grid" />
              <div className="select-board-line select-board-line-one" />
              <div className="select-board-line select-board-line-two" />
              <div className="select-board-note select-board-note-one">Идеи</div>
              <div className="select-board-note select-board-note-two">Планы</div>
              <div className="select-board-note select-board-note-three" />
            </div>
            <div className="select-card-label">
              <span>Пространство</span>
              <ArrowUpRight size={22} strokeWidth={1.5} />
            </div>
          </Link>

          <Link className="select-card select-card-files" href="/files">
            <div className="select-card-visual select-files-visual" aria-hidden="true">
              <div className="select-files-sheet select-files-sheet-back" />
              <div className="select-files-sheet select-files-sheet-front"><span /><span /><span /><i /></div>
              <div className="select-files-mark" />
            </div>
            <div className="select-card-label">
              <span>Файлы</span>
              <ArrowUpRight size={22} strokeWidth={1.5} />
            </div>
          </Link>

          <Link className="select-card select-card-notes" href="/notes">
            <div className="select-card-visual select-notes-visual" aria-hidden="true">
              <div className="select-paper select-paper-back" />
              <div className="select-paper select-paper-front">
                <span />
                <span />
                <span />
                <i />
              </div>
              <div className="select-paper-tab" />
            </div>
            <div className="select-card-label">
              <span>Заметки</span>
              <ArrowUpRight size={22} strokeWidth={1.5} />
            </div>
          </Link>
        </div>
      </section>

      <footer className="select-footer">
        <a href="mailto:hello@luno.space">Обратная связь</a>
        <span className="select-footer-rule" />
      </footer>
    </main>
  );
}
