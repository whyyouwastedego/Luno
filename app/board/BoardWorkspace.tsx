"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, LoaderCircle, Moon, Pencil, Sun, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "../../lib/supabase/client";
import "luno-canvas/index.css";
import "./board.css";

const CanvasEditor = dynamic(
  () => import("luno-canvas").then((module) => module.Excalidraw),
  { ssr: false, loading: () => <div className="luno-board-loading">Открываем пространство…</div> },
);

const STORAGE_KEY = "luno-board-scene";
const BOARD_NAME_KEY = "luno-board-name";
const EMPTY_SCENE = { elements: [], appState: { viewBackgroundColor: "#f6f5f0", gridSize: 20 }, files: {} };

export default function BoardWorkspace() {
  const router = useRouter();
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [initialData, setInitialData] = useState<any>(EMPTY_SCENE);
  const [ready, setReady] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [boardName, setBoardName] = useState("Моё пространство");
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("Моё пространство");
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("luno-theme") === "dark" ? "dark" : "light";
    setTheme(savedTheme);
    const savedBoardName = window.localStorage.getItem(BOARD_NAME_KEY)?.trim();
    if (savedBoardName) {
      setBoardName(savedBoardName);
      setNameDraft(savedBoardName);
    }
    document.documentElement.dataset.theme = savedTheme;

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      router.replace("/login?next=/board");
      return;
    }

    let active = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error || !data.session) {
        router.replace("/login?next=/board");
        return;
      }

      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed.elements)) setInitialData(parsed);
        }
      } catch {
        window.localStorage.removeItem(STORAGE_KEY);
      }
      setAuthorized(true);
      setReady(true);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (active && event === "SIGNED_OUT") router.replace("/login?next=/board");
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [router]);

  const handleChange = useCallback((elements: readonly any[], appState: any, files: Record<string, any>) => {
    const {
      collaborators, selectedElementIds, selectedGroupIds, editingElement,
      editingLinearElement, cursorButton, cursorType, activeTool, openMenu,
      contextMenu, ...stableAppState
    } = appState || {};
    const scene = { elements: [...elements], appState: stableAppState, files: files || {} };
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(scene));
      } catch {
      }
    }, 500);
  }, []);

  useEffect(() => {
    const root = document.querySelector(".luno-board-canvas");
    if (!root) return;

    const removeUnwantedControls = () => {
      root.querySelectorAll("button, a, [role='button'], [role='menuitem'], [title], [aria-label]").forEach((element) => {
        const node = element as HTMLElement;
        const label = [
          node.innerText,
          node.getAttribute("aria-label"),
          node.getAttribute("title"),
          node.getAttribute("data-testid"),
        ].filter(Boolean).join(" ").replace(/\\s+/g, " ").trim().toLowerCase();

        if (label.includes("библиотек") || label.includes("library") || label.includes("find on canvas") || label.includes("найти на холсте")) {
          const target = node.closest("button, a, [role='button'], [role='menuitem']") as HTMLElement | null;
          const item = target || node;
          if (item.style.display !== "none") {
            item.style.display = "none";
            item.setAttribute("aria-hidden", "true");
          }
        }
      });
    };

    removeUnwantedControls();
    // Observe only inserted/removed UI. Watching attributes here would observe
    // our own hide operation and can create an endless MutationObserver loop.
    const observer = new MutationObserver(removeUnwantedControls);
    observer.observe(root, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [ready]);

  function saveBoardName() {
    const next = nameDraft.trim() || "Моё пространство";
    setBoardName(next);
    setNameDraft(next);
    window.localStorage.setItem(BOARD_NAME_KEY, next);
    setEditingName(false);
  }

  function toggleTheme() {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem("luno-theme", next);
  }

  if (!authorized) {
    return <main className="luno-board-page"><div className="luno-board-loading"><LoaderCircle className="auth-spinner" size={18} /> Проверяем вход в Luno…</div></main>;
  }

  return (
    <main className="luno-board-page">
      <header className="luno-board-header">
        <div className="luno-board-brand-area">
          <Link className="luno-board-brand" href="/">
            <span>Luno</span><small>пространство для идей</small>
          </Link>
          <span className="luno-board-divider" />
          <div className="luno-board-title">
            {editingName ? (
              <form className="luno-board-name-form" onSubmit={(event) => {
                event.preventDefault();
                const next = nameDraft.trim() || "Моё пространство";
                setBoardName(next);
                setNameDraft(next);
                window.localStorage.setItem(BOARD_NAME_KEY, next);
                setEditingName(false);
              }}>
                <input aria-label="Название холста" autoFocus maxLength={60} value={nameDraft} onChange={(event) => setNameDraft(event.target.value)} />
                <button type="submit" aria-label="Сохранить название"><Check size={14} /></button>
                <button type="button" aria-label="Отменить переименование" onClick={() => { setNameDraft(boardName); setEditingName(false); }}><X size={14} /></button>
              </form>
            ) : (
              <button className="luno-board-name-edit" type="button" onClick={() => { setNameDraft(boardName); setEditingName(true); }} title="Переименовать холст">
                <strong>{boardName}</strong><Pencil size={12} />
              </button>
            )}
            <small>Бесконечный холст</small>
          </div>
        </div>
        <div className="luno-board-controls">
          <button className="luno-board-theme" onClick={toggleTheme} aria-label="Переключить тему">
            {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
          </button>
          <button className="luno-board-back" onClick={async () => {
            await getSupabaseBrowserClient()?.auth.signOut();
            router.replace("/login");
          }}>Выйти</button>
          <Link className="luno-board-back" href="/"><ArrowLeft size={14} /> На главную</Link>
        </div>
      </header>
      <section className="luno-board-canvas" aria-label="Рабочее пространство Luno">
        {ready && <CanvasEditor
          initialData={initialData}
          onChange={handleChange}
          theme={theme}
          name="Luno"
          langCode="ru-RU"
          gridModeEnabled
          UIOptions={{
            canvasActions: {
              loadScene: true,
              saveToActiveFile: true,
              export: { saveFileToDisk: true },
              toggleTheme: false,
              changeViewBackgroundColor: true,
            },
          }}
        />}
      </section>
    </main>
  );
}
