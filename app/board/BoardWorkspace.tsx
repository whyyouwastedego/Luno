"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronDown, Cloud, HardDrive, Plus, Sun, Moon } from "lucide-react";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import "@excalidraw/excalidraw/index.css";
import "./board.css";

const Excalidraw = dynamic(
  () => import("@excalidraw/excalidraw").then((module) => module.Excalidraw),
  { ssr: false, loading: () => <div className="luno-board-loading">Готовим пространство…</div> },
);

type Board = { id: string; name: string; owner_id: string };
type Scene = { elements: any[]; appState: Record<string, any>; files: Record<string, any> };
type Mode = "local" | "online";
const EMPTY_SCENE: Scene = { elements: [], appState: {}, files: {} };
const STORAGE_KEY = "luno-board-scene-v1";
let client: SupabaseClient | null = null;

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  if (!client) client = createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  return client;
}

function readLocalScene(): Scene {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_SCENE;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed?.elements) ? { ...EMPTY_SCENE, ...parsed } : EMPTY_SCENE;
  } catch {
    return EMPTY_SCENE;
  }
}

function cleanScene(elements: readonly any[], appState: any, files: Record<string, any>): Scene {
  const {
    collaborators, selectedElementIds, selectedGroupIds, editingElement,
    editingLinearElement, cursorButton, cursorType, activeTool, openMenu,
    contextMenu, ...stableAppState
  } = appState || {};
  return { elements: [...elements], appState: stableAppState, files: files || {} };
}

export default function BoardWorkspace() {
  const [mode, setMode] = useState<Mode>("local");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [boards, setBoards] = useState<Board[]>([]);
  const [boardId, setBoardId] = useState("");
  const [boardName, setBoardName] = useState("Моё пространство");
  const [scene, setScene] = useState<Scene>(EMPTY_SCENE);
  const [userId, setUserId] = useState("");
  const [status, setStatus] = useState("Личная доска · сохраняется на устройстве");
  const [loading, setLoading] = useState(false);
  const [onlineReady, setOnlineReady] = useState(false);
  const apiRef = useRef<any>(null);
  const channelRef = useRef<any>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const remoteUpdateRef = useRef(false);
  const sceneRef = useRef<Scene>(EMPTY_SCENE);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("luno-theme") === "dark" ? "dark" : "light";
    setTheme(savedTheme);
    document.documentElement.dataset.theme = savedTheme;
    const local = readLocalScene();
    sceneRef.current = local;
    setScene(local);

    const supabase = getSupabase();
    if (!supabase) {
      setStatus("Локальная доска · Supabase пока не настроен");
      return;
    }
    let alive = true;
    void (async () => {
      const { data, error } = await supabase.auth.getUser();
      if (!alive) return;
      if (error || !data.user) {
        setStatus("Локальная доска · войди, чтобы работать онлайн");
        return;
      }
      setUserId(data.user.id);
      const { data: rows, error: boardsError } = await supabase
        .from("boards").select("id,name,owner_id").order("created_at", { ascending: false });
      if (!alive) return;
      if (boardsError) {
        setStatus("Онлайн-доски пока не подключены к базе");
        return;
      }
      const list = (rows || []) as Board[];
      setBoards(list);
      setBoardId(list[0]?.id || "");
      setOnlineReady(true);
      setStatus("Аккаунт подключён");
    })();
    return () => { alive = false; };
  }, []);

  useEffect(() => { sceneRef.current = scene; }, [scene]);

  useEffect(() => {
    if (mode === "local") {
      const local = readLocalScene();
      sceneRef.current = local;
      setScene(local);
      setStatus("Личная доска · сохраняется на устройстве");
      return;
    }
    const supabase = getSupabase();
    if (!supabase || !boardId || !userId) {
      setScene(EMPTY_SCENE);
      return;
    }
    let alive = true;
    const currentBoard = boardId;
    setLoading(true);
    setStatus("Загружаем общую доску…");
    const channel = supabase.channel("luno-board-" + currentBoard, {
      config: { broadcast: { self: false } },
    }).on("broadcast", { event: "scene" }, ({ payload }: any) => {
      if (!alive || !payload?.scene || payload.userId === userId) return;
      const incoming = payload.scene as Scene;
      remoteUpdateRef.current = true;
      sceneRef.current = incoming;
      setScene(incoming);
      apiRef.current?.updateScene({ elements: incoming.elements, appState: incoming.appState, captureUpdate: "NEVER" });
      apiRef.current?.addFiles(Object.values(incoming.files || {}));
      window.setTimeout(() => { remoteUpdateRef.current = false; }, 0);
      setStatus("Изменения команды получены");
    }).subscribe((state: string) => {
      if (state === "SUBSCRIBED" && alive) setStatus("Онлайн · соединение активно");
      if ((state === "CHANNEL_ERROR" || state === "TIMED_OUT") && alive) setStatus("Не удалось подключиться к Realtime");
    });
    channelRef.current = channel;
    void (async () => {
      const { data, error } = await supabase.from("board_items").select("data")
        .eq("id", currentBoard).eq("board_id", currentBoard).maybeSingle();
      if (!alive) return;
      if (error) {
        setStatus("Не удалось загрузить доску: " + error.message);
        setLoading(false);
        return;
      }
      const stored = data?.data;
      const next: Scene = stored?.kind === "excalidraw-scene"
        ? { elements: stored.elements || [], appState: stored.appState || {}, files: stored.files || {} }
        : EMPTY_SCENE;
      sceneRef.current = next;
      setScene(next);
      apiRef.current?.updateScene({ elements: next.elements, appState: next.appState, captureUpdate: "NEVER" });
      apiRef.current?.addFiles(Object.values(next.files || {}));
      setLoading(false);
      setStatus("Онлайн · соединение активно");
    })();
    return () => {
      alive = false;
      if (channelRef.current === channel) channelRef.current = null;
      void supabase.removeChannel(channel);
    };
  }, [mode, boardId, userId]);

  useEffect(() => () => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
  }, []);

  const persistScene = useCallback((next: Scene) => {
    sceneRef.current = next;
    if (mode === "local") {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        setStatus("Все изменения сохранены");
      } catch {
        setStatus("Не удалось сохранить доску в браузере");
      }
      return;
    }
    const supabase = getSupabase();
    if (!supabase || !boardId || !userId || remoteUpdateRef.current) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
      const payload = { kind: "excalidraw-scene", ...next };
      const { error } = await supabase.from("board_items").upsert({
        id: boardId, board_id: boardId, data: payload, updated_at: new Date().toISOString(),
      }, { onConflict: "id" });
      if (error) {
        setStatus("Ошибка сохранения: " + error.message);
        return;
      }
      await channelRef.current?.send({ type: "broadcast", event: "scene", payload: { scene: next, userId } });
      setStatus("Синхронизировано");
    }, 650);
  }, [mode, boardId, userId]);

  const handleChange = useCallback((elements: readonly any[], appState: any, files: Record<string, any>) => {
    if (!remoteUpdateRef.current) persistScene(cleanScene(elements, appState, files));
  }, [persistScene]);

  async function createBoard() {
    const supabase = getSupabase();
    if (!supabase || !userId) {
      setStatus("Войди в аккаунт, чтобы создать общую доску");
      return;
    }
    const name = boardName.trim() || "Моё пространство";
    const { data, error } = await supabase.from("boards").insert({ name, owner_id: userId })
      .select("id,name,owner_id").single();
    if (error) {
      setStatus("Не удалось создать доску: " + error.message);
      return;
    }
    const created = data as Board;
    setBoards((current) => [created, ...current]);
    setBoardId(created.id);
    setMode("online");
    setStatus("Общая доска создана");
  }

  function changeTheme() {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem("luno-theme", next);
  }

  return (
    <main className="luno-board-page">
      <header className="luno-board-header">
        <div className="luno-board-brand-area">
          <Link className="luno-board-brand" href="/"><span>Luno</span><small>пространство для идей</small></Link>
          <span className="luno-board-divider" />
          <div className="luno-board-title"><strong>Доска</strong><small>Бесконечное пространство</small></div>
        </div>
        <div className="luno-board-controls">
          <div className="luno-board-mode" role="group" aria-label="Режим доски">
            <button className={mode === "local" ? "active" : ""} onClick={() => setMode("local")}><HardDrive size={14} /> Личная</button>
            <button className={mode === "online" ? "active" : ""} onClick={() => {
              if (!userId) { setStatus("Войди в аккаунт, чтобы открыть общие доски"); return; }
              setMode("online");
            }}><Cloud size={14} /> Командная</button>
          </div>
          {mode === "online" && (
            <>
              <select aria-label="Выбрать доску" value={boardId} onChange={(event) => setBoardId(event.target.value)}>
                <option value="">Выбери доску</option>
                {boards.map((board) => <option key={board.id} value={board.id}>{board.name}</option>)}
              </select>
              <input className="luno-board-name-input" value={boardName} onChange={(event) => setBoardName(event.target.value)} aria-label="Название новой доски" placeholder="Название доски" />
              <button className="luno-board-create" onClick={createBoard}><Plus size={14} /> Создать</button>
            </>
          )}
          <button className="luno-board-theme" onClick={changeTheme} aria-label="Переключить тему">
            {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
          </button>
          <Link className="luno-board-back" href="/"><ArrowLeft size={14} /> На главную</Link>
        </div>
      </header>
      <div className="luno-board-subbar">
        <span className="luno-board-current">{mode === "local" ? "Личное пространство" : boards.find((board) => board.id === boardId)?.name || "Командное пространство"}</span>
        <span className="luno-board-status"><i className={loading ? "loading" : ""} />{loading ? "Загрузка…" : status}</span>
      </div>
      <section className="luno-board-canvas">
        <Excalidraw
          key={mode + ":" + (mode === "online" ? boardId : "local")}
          excalidrawAPI={(api: any) => {
            apiRef.current = api;
            const current = sceneRef.current;
            if (current.elements.length) {
              api.updateScene({ elements: current.elements, appState: current.appState, captureUpdate: "NEVER" });
              api.addFiles(Object.values(current.files || {}));
            }
          }}
          initialData={scene}
          onChange={handleChange}
          theme={theme}
          name="Luno"
          langCode="ru-RU"
          gridModeEnabled
          UIOptions={{ canvasActions: { loadScene: true, saveToActiveFile: true, export: { saveFileToDisk: true }, toggleTheme: false, changeViewBackgroundColor: true } }}
        />
      </section>
      {mode === "online" && !onlineReady && <div className="luno-board-hint">Общие доски появятся после подключения таблиц Supabase.</div>}
    </main>
  );
}
