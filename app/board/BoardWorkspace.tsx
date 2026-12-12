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

function validateBoardEmbed(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return false;
    const host = url.hostname.toLowerCase();
    if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host === "::1" || host.startsWith("fc") || host.startsWith("fd") || host.startsWith("fe80:")) return false;
    const parts = host.split(".").map(Number);
    if (parts.length === 4 && parts.every((part) => Number.isInteger(part) && part >= 0 && part <= 255)) {
      if (parts[0] === 10 || parts[0] === 127 || parts[0] === 0 || (parts[0] === 169 && parts[1] === 254) || (parts[0] === 192 && parts[1] === 168) || (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31)) return false;
    }
    return true;
  } catch {
    return false;
  }
}

export default function BoardWorkspace() {
  const router = useRouter();
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [initialData, setInitialData] = useState<any>(EMPTY_SCENE);
  const [ready, setReady] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [syncState, setSyncState] = useState<"saved" | "saving" | "error">("saved");
  const [boardName, setBoardName] = useState("Моё пространство");
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("Моё пространство");
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const localSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const userIdRef = useRef<string | null>(null);
  const sceneRef = useRef<any>(EMPTY_SCENE);
  const boardNameRef = useRef("Моё пространство");
  const pendingSaveRef = useRef<{ scene: any; name: string } | null>(null);
  const saveRunningRef = useRef(false);

  const persistBoard = useCallback(async (scene: any, name: string) => {
    const supabase = getSupabaseBrowserClient();
    const userId = userIdRef.current;
    if (!supabase || !userId) throw new Error("Нет активной сессии для сохранения доски.");

    // Keep only the newest pending snapshot instead of queuing every stale scene.
    pendingSaveRef.current = { scene, name };
    setSyncState("saving");
    if (saveRunningRef.current) return;
    saveRunningRef.current = true;
    try {
      while (pendingSaveRef.current) {
        const snapshot = pendingSaveRef.current;
        pendingSaveRef.current = null;
        const { error } = await supabase.from("user_boards").upsert({
          user_id: userId, board_name: snapshot.name, scene: snapshot.scene,
          updated_at: new Date().toISOString(),
        }, { onConflict: "user_id" });
        if (error) throw error;
      }
      setSyncState("saved");
    } catch (error) {
      setSyncState("error");
      throw error;
    } finally {
      saveRunningRef.current = false;
    }
  }, []);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("luno-theme") === "dark" ? "dark" : "light";
    setTheme(savedTheme);
    document.documentElement.dataset.theme = savedTheme;

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      router.replace("/login?next=/board");
      return;
    }

    let active = true;
    const loadBoard = async () => {
      try {
        let sessionTimeout: number | undefined;
        const sessionResult = await Promise.race([
          supabase.auth.getSession(),
          new Promise<never>((_, reject) => {
            sessionTimeout = window.setTimeout(
              () => reject(new Error("Истекло время проверки авторизации.")), 15000
            );
          }),
        ]).finally(() => {
          if (sessionTimeout) clearTimeout(sessionTimeout);
        });
        if (!active) return;
        const { data, error } = sessionResult;
        if (error || !data.session) {
          router.replace("/login?next=/board");
          return;
        }

        const userId = data.session.user.id;
        userIdRef.current = userId;

        // Cloud data is authoritative. Never fall back to local data after a failed cloud read.
        const { data: cloudBoard, error: queryError } = await supabase
          .from("user_boards")
          .select("scene, board_name")
          .eq("user_id", userId)
          .abortSignal(AbortSignal.timeout(15000))
          .maybeSingle();

        if (!active) return;
        if (queryError) throw queryError;

      if (cloudBoard?.scene && Array.isArray(cloudBoard.scene.elements)) {
        sceneRef.current = cloudBoard.scene;
        setInitialData(cloudBoard.scene);
        const cloudName = (cloudBoard.board_name || "Моё пространство").trim();
        boardNameRef.current = cloudName;
        setBoardName(cloudName);
        setNameDraft(cloudName);
        // Do not synchronously serialize a potentially huge cloud scene during startup.
        try { window.localStorage.setItem(BOARD_NAME_KEY, cloudName); } catch { /* cloud copy remains authoritative */ }
      } else {
        let localScene = EMPTY_SCENE;
        let localName = window.localStorage.getItem(BOARD_NAME_KEY)?.trim() || "Моё пространство";
        try {
          const raw = window.localStorage.getItem(STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed.elements)) localScene = parsed;
          }
        } catch {
          window.localStorage.removeItem(STORAGE_KEY);
        }
        sceneRef.current = localScene;
        boardNameRef.current = localName;
        setInitialData(localScene);
        setBoardName(localName);
        setNameDraft(localName);
        // Migrate only a non-empty local board; never initialize cloud with an empty scene.
        if (localScene.elements.length > 0) {
          try { await persistBoard(localScene, localName); }
          catch {
            setLoadError("Не удалось перенести локальную доску в облако. Локальная копия не удалена. Обнови страницу после восстановления соединения.");
            return;
          }
        }
      }

        setAuthorized(true);
        setReady(true);
      } catch (error) {
        console.error("Luno board initialization failed:", error);
        if (active) setLoadError("Не удалось открыть доску. Проверь подключение и авторизацию, затем обнови страницу. Данные не изменены.");
      }
    };
    void loadBoard();

    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (active && event === "SIGNED_OUT") router.replace("/login?next=/board");
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
      if (saveTimer.current) clearTimeout(saveTimer.current);
      if (localSaveTimer.current) clearTimeout(localSaveTimer.current);
    };
  }, [router, persistBoard]);

  const handleChange = useCallback((elements: readonly any[], appState: any, files: Record<string, any>) => {
    const {
      collaborators, selectedElementIds, selectedGroupIds, editingElement,
      editingLinearElement, cursorButton, cursorType, activeTool, openMenu,
      contextMenu, ...stableAppState
    } = appState || {};
    const scene = { elements: [...elements], appState: stableAppState, files: files || {} };
    sceneRef.current = scene;

    // Debounce serialization: writing a large scene synchronously on every pointer
    // update can freeze the canvas, especially when it contains image files.
    if (localSaveTimer.current) clearTimeout(localSaveTimer.current);
    localSaveTimer.current = setTimeout(() => {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sceneRef.current));
        window.localStorage.setItem(BOARD_NAME_KEY, boardNameRef.current);
      } catch (error) {
        console.warn("Luno local recovery copy could not be updated:", error);
      }
    }, 250);

    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      void persistBoard(sceneRef.current, boardNameRef.current).catch((error) => {
        console.error("Board cloud save failed; local recovery copy is retained:", error);
      });
    }, 1000);
  }, [persistBoard]);

  useEffect(() => {
    const root = document.querySelector(".luno-board-canvas");
    if (!root) return;

    const removeUnwantedControls = () => {
      root.querySelectorAll("*").forEach((element) => {
        const node = element as HTMLElement;
        if (node.children.length === 0 && node.textContent?.trim().toLowerCase() === "generate") {
          node.style.display = "none";
          node.setAttribute("aria-hidden", "true");
        }
      });

      root.querySelectorAll("button, a, [role='button'], [role='menuitem'], [title], [aria-label]").forEach((element) => {
        const node = element as HTMLElement;
        const label = [
          node.innerText,
          node.getAttribute("aria-label"),
          node.getAttribute("title"),
          node.getAttribute("data-testid"),
        ].filter(Boolean).join(" ").replace(/\\s+/g, " ").trim().toLowerCase();

        if (label.includes("библиотек") || label.includes("library") || label.includes("find on canvas") || label.includes("найти на холсте") || ((label.includes("mermaid") || label.includes("мермейд")) && label.includes("excalidraw"))) {
          const target = node.closest("button, a, [role='button'], [role='menuitem'], [class*='dropdown-menu-item'], [class*='menu-item']") as HTMLElement | null;
          const item = target || node;
          if (item.style.display !== "none") {
            item.style.display = "none";
            item.setAttribute("aria-hidden", "true");
          }
        }
      });
    };

    removeUnwantedControls();
    const observer = new MutationObserver(removeUnwantedControls);
    observer.observe(root, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [ready]);

  async function commitBoardName() {
    const next = nameDraft.trim() || "Моё пространство";
    boardNameRef.current = next;
    setBoardName(next);
    setNameDraft(next);
    window.localStorage.setItem(BOARD_NAME_KEY, next);
    setEditingName(false);
    await persistBoard(sceneRef.current, next);
  }

  function toggleTheme() {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem("luno-theme", next);
  }

  if (loadError) {
    return <main className="luno-board-page"><div className="luno-board-loading" role="alert">{loadError}</div></main>;
  }
  if (!authorized) {
    return <main className="luno-board-page"><div className="luno-board-loading"><LoaderCircle className="auth-spinner" size={18} /> Проверяем вход в Luno…</div></main>;
  }

  return (
    <main className="luno-board-page">
      <header className="luno-board-header">
        <div className="luno-board-brand-area">
          <div className="luno-board-title">
            {editingName ? (
              <form className="luno-board-name-form" onSubmit={(event) => { event.preventDefault(); void commitBoardName(); }}>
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
          <span className={"luno-board-sync is-" + syncState} role="status" aria-live="polite">{syncState === "saving" ? "Сохраняем…" : syncState === "error" ? "Ошибка сохранения" : "Сохранено"}</span>
          {syncState === "error" && <button className="luno-board-sync-retry" type="button" onClick={() => { void persistBoard(sceneRef.current, boardNameRef.current).catch(() => {}); }}>Повторить</button>}
          <button className="luno-board-theme" onClick={toggleTheme} aria-label="Переключить тему">
            {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
          </button>
          <button className="luno-board-back luno-board-logout" onClick={async () => {
            await getSupabaseBrowserClient()?.auth.signOut();
            router.replace("/login");
          }}>Выйти</button>
          <Link className="luno-board-back luno-board-home" href="/select"><ArrowLeft size={14} /> Назад</Link>
        </div>
      </header>
      <section className="luno-board-canvas" aria-label="Рабочее пространство Luno">
        {ready && <CanvasEditor
          initialData={initialData}
          onChange={handleChange}
          theme={theme}
          name="Luno"
          langCode="ru-RU"
          validateEmbeddable={validateBoardEmbed}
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
