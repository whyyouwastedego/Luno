"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Moon, Sun } from "lucide-react";
import "./board.css";

const Excalidraw = dynamic(
  () => import("@excalidraw/excalidraw").then((module) => module.Excalidraw),
  { ssr: false, loading: () => <div className="luno-board-loading">Открываем пространство…</div> },
);

const STORAGE_KEY = "luno-excalidraw-scene";
const EMPTY_SCENE = { elements: [], appState: { viewBackgroundColor: "#f6f5f0", gridSize: 20 }, files: {} };

export default function BoardWorkspace() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [initialData, setInitialData] = useState<any>(EMPTY_SCENE);
  const [ready, setReady] = useState(false);
  const [saveState, setSaveState] = useState("Все изменения сохраняются автоматически");
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("luno-theme") === "dark" ? "dark" : "light";
    setTheme(savedTheme);
    document.documentElement.dataset.theme = savedTheme;

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.elements)) setInitialData(parsed);
      }
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    }
    setReady(true);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, []);

  const handleChange = useCallback((elements: readonly any[], appState: any, files: Record<string, any>) => {
    const {
      collaborators, selectedElementIds, selectedGroupIds, editingElement,
      editingLinearElement, cursorButton, cursorType, activeTool, openMenu,
      contextMenu, ...stableAppState
    } = appState || {};
    const scene = { elements: [...elements], appState: stableAppState, files: files || {} };
    setSaveState("Сохранение…");
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(scene));
        setSaveState("Сохранено");
      } catch {
        setSaveState("Не удалось сохранить — возможно, слишком много изображений");
      }
    }, 500);
  }, []);

  function toggleTheme() {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem("luno-theme", next);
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
            <strong>Моё пространство</strong>
            <small>Бесконечный холст</small>
          </div>
        </div>
        <div className="luno-board-controls">
          <span className="luno-board-save-status"><i />{saveState}</span>
          <button className="luno-board-theme" onClick={toggleTheme} aria-label="Переключить тему">
            {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
          </button>
          <Link className="luno-board-back" href="/"><ArrowLeft size={14} /> На главную</Link>
        </div>
      </header>
      <section className="luno-board-canvas" aria-label="Рабочее пространство Luno">
        {ready && (
          <Excalidraw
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
          />
        )}
      </section>
    </main>
  );
}
