"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, LoaderCircle, Map, Moon, Pencil, Sun, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "../../lib/supabase/client";
import { Controls } from "../../components/Frame";
import { useLanguage } from "../../components/LanguageProvider";
import "luno-canvas/index.css";
import "./board.css";

const CanvasEditor = dynamic(
  () => import("luno-canvas").then((module) => module.Excalidraw),
  { ssr: false, loading: () => <div className="lnk-board-loading">Открываем пространство…</div> },
);

const STORAGE_KEY = "lnk-board-scene";
const LEGACY_STORAGE_KEY = "luno-board-scene";
const BOARD_NAME_KEY = "lnk-board-name";
const LEGACY_BOARD_NAME_KEY = "luno-board-name";
const EMPTY_SCENE = { elements: [], appState: { viewBackgroundColor: "#F3F4F4", gridSize: 20 }, files: {} };
const BOARD_DB_NAME = "lnk-board-local";
const BOARD_DB_STORE = "snapshots";
const BOARD_BUCKET = "board-assets";
function openBoardDb(): Promise<IDBDatabase> { return new Promise((resolve, reject) => { const request = indexedDB.open(BOARD_DB_NAME, 1); request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains(BOARD_DB_STORE)) request.result.createObjectStore(BOARD_DB_STORE); }; request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); }); }
async function writeLocalScene(scene: any, name: string) { const db = await openBoardDb(); await new Promise<void>((resolve, reject) => { const tx = db.transaction(BOARD_DB_STORE, "readwrite"); tx.objectStore(BOARD_DB_STORE).put({ scene, name, savedAt: Date.now() }, "current"); tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error); }); db.close(); }
async function readLocalScene(): Promise<{ scene: any; name: string } | null> { const db = await openBoardDb(); const result = await new Promise<any>((resolve, reject) => { const request = db.transaction(BOARD_DB_STORE, "readonly").objectStore(BOARD_DB_STORE).get("current"); request.onsuccess = () => resolve(request.result ?? null); request.onerror = () => reject(request.error); }); db.close(); return result; }
function dataUrlToBlob(dataUrl: string): Blob { const parts = dataUrl.split(","); const mime = parts[0].match(/data:([^;]+)/)?.[1] || "application/octet-stream"; const binary = atob(parts[1] || ""); const bytes = new Uint8Array(binary.length); for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i); return new Blob([bytes], { type: mime }); }
function blobToDataUrl(blob: Blob): Promise<string> { return new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(reader.error); reader.readAsDataURL(blob); }); }
async function prepareCloudScene(scene: any, supabase: any, userId: string) { const files: Record<string, any> = {}; for (const [fileId, file] of Object.entries(scene.files || {}) as Array<[string, any]>) { if (file?.dataURL?.startsWith("data:")) { const blob = dataUrlToBlob(file.dataURL); const mime = blob.type || file.mimeType || "image/png"; const ext = mime === "image/jpeg" ? "jpg" : mime === "image/webp" ? "webp" : mime === "image/gif" ? "gif" : mime === "image/svg+xml" ? "svg" : "png"; const storagePath = userId + "/" + fileId + "." + ext; const result = await supabase.storage.from(BOARD_BUCKET).upload(storagePath, blob, { contentType: mime, upsert: true }); if (result.error) throw result.error; const metadata = { ...file }; delete metadata.dataURL; files[fileId] = { ...metadata, storagePath }; } else files[fileId] = file; } return { ...scene, files }; }
async function restoreCloudScene(scene: any, supabase: any) { const files: Record<string, any> = {}; for (const [fileId, file] of Object.entries(scene.files || {}) as Array<[string, any]>) { if (file?.storagePath && !file.dataURL) { const result = await supabase.storage.from(BOARD_BUCKET).download(file.storagePath); if (result.error) throw result.error; files[fileId] = { ...file, dataURL: await blobToDataUrl(result.data) }; } else files[fileId] = file; } return { ...scene, files }; }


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

function BoardMiniMap({ isMobile, appState, apiRef }: { isMobile: boolean; appState: any; apiRef: { current: any } }) {
  const [open, setOpen] = useState(false);
  const sceneElements = open ? apiRef.current?.getSceneElements?.() ?? [] : [];
  const elements = sceneElements.filter((element: any) =>
    element && !element.isDeleted && [element.x, element.y, element.width, element.height].every(Number.isFinite)
  );
  const zoom = Math.max(appState.zoom?.value ?? 1, 0.01);
  const viewport = {
    x: -(appState.scrollX ?? 0),
    y: -(appState.scrollY ?? 0),
    width: (appState.width ?? 800) / zoom,
    height: (appState.height ?? 600) / zoom,
  };
  const bounds = elements.map((element: any) => ({
    minX: Math.min(element.x, element.x + element.width),
    minY: Math.min(element.y, element.y + element.height),
    maxX: Math.max(element.x, element.x + element.width),
    maxY: Math.max(element.y, element.y + element.height),
  }));
  const minX = Math.min(viewport.x, ...bounds.map((bound: any) => bound.minX));
  const minY = Math.min(viewport.y, ...bounds.map((bound: any) => bound.minY));
  const maxX = Math.max(viewport.x + viewport.width, ...bounds.map((bound: any) => bound.maxX));
  const maxY = Math.max(viewport.y + viewport.height, ...bounds.map((bound: any) => bound.maxY));
  const paddingX = Math.max((maxX - minX) * 0.04, 30);
  const paddingY = Math.max((maxY - minY) * 0.04, 30);
  const viewMinX = minX - paddingX;
  const viewMinY = minY - paddingY;
  const viewWidth = Math.max(maxX - minX + paddingX * 2, 200);
  const viewHeight = Math.max(maxY - minY + paddingY * 2, 140);

  function centerOnWorld(x: number, y: number) {
    const current = apiRef.current?.getAppState?.();
    if (!current) return;
    const currentZoom = Math.max(current.zoom?.value ?? 1, 0.01);
    apiRef.current.updateScene({
      appState: {
        scrollX: (current.width ?? 800) / (2 * currentZoom) - x,
        scrollY: (current.height ?? 600) / (2 * currentZoom) - y,
      },
    });
  }

  function navigateFromMap(event: any) {
    event.stopPropagation();
    const svg = event.currentTarget as SVGSVGElement;
    const matrix = svg.getScreenCTM();
    if (!matrix) return;
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    const worldPoint = point.matrixTransform(matrix.inverse());
    centerOnWorld(worldPoint.x, worldPoint.y);
  }

  return (
    <div className={"lnk-minimap" + (isMobile ? " is-mobile" : "")} onPointerDown={(event) => event.stopPropagation()}>
      <button
        className="lnk-minimap__trigger"
        type="button"
        aria-label="Мини-карта доски"
        aria-expanded={open}
        title="Мини-карта"
        onClick={() => setOpen((value) => !value)}
      >
        <Map size={16} /><span>Карта</span>
      </button>
      {open && (
        <div className="lnk-minimap__panel">
          <div className="lnk-minimap__heading"><strong>Мини-карта</strong><span>Нажми, чтобы перейти</span></div>
          <svg
            className="lnk-minimap__svg"
            viewBox={viewMinX + " " + viewMinY + " " + viewWidth + " " + viewHeight}
            role="button"
            tabIndex={0}
            aria-label="Перейти к выбранной области доски"
            onClick={navigateFromMap}
            onKeyDown={(event: any) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                centerOnWorld((minX + maxX) / 2, (minY + maxY) / 2);
              }
            }}
          >
            {elements.slice(0, 250).map((element: any) => {
              const x = Math.min(element.x, element.x + element.width);
              const y = Math.min(element.y, element.y + element.height);
              const width = Math.max(Math.abs(element.width), 2);
              const height = Math.max(Math.abs(element.height), 2);
              const isEllipse = element.type === "ellipse";
              const fill = element.backgroundColor && element.backgroundColor !== "transparent"
                ? element.backgroundColor
                : "none";
              const fillOpacity = fill === "none" ? 0 : 0.7;
              const stroke = element.strokeColor || "var(--accent)";
              const strokeOpacity = Math.max(0.25, Math.min(1, (element.opacity ?? 100) / 100));
              return isEllipse
                ? <ellipse key={element.id} cx={x + width / 2} cy={y + height / 2} rx={width / 2} ry={height / 2} fill={fill} fillOpacity={fillOpacity} stroke={stroke} strokeOpacity={strokeOpacity} strokeWidth={1} vectorEffect="non-scaling-stroke" />
                : <rect key={element.id} x={x} y={y} width={width} height={height} rx={element.type === "frame" ? 2 : 1} fill={fill} fillOpacity={fillOpacity} stroke={stroke} strokeOpacity={strokeOpacity} strokeWidth={1} vectorEffect="non-scaling-stroke" />;
            })}
            <rect
              className="lnk-minimap__viewport"
              x={viewport.x}
              y={viewport.y}
              width={viewport.width}
              height={viewport.height}
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          {elements.length === 0 && <span className="lnk-minimap__empty">Добавь фигуру, чтобы увидеть её здесь</span>}
        </div>
      )}
    </div>
  );
}

export default function BoardWorkspace() {
  const { locale } = useLanguage();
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
  const excalidrawApiRef = useRef<any>(null);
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
        const cloudScene = await prepareCloudScene(snapshot.scene, supabase, userId);
        const { error } = await supabase.from("user_boards").upsert({
          user_id: userId, board_name: snapshot.name, scene: cloudScene,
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
    for (const [currentKey, legacyKey] of [[STORAGE_KEY, LEGACY_STORAGE_KEY], [BOARD_NAME_KEY, LEGACY_BOARD_NAME_KEY]]) {
      const currentValue = window.localStorage.getItem(currentKey);
      const legacyValue = window.localStorage.getItem(legacyKey);
      if (!currentValue && legacyValue) { try { window.localStorage.setItem(currentKey, legacyValue); } catch (error) { console.warn("Could not migrate local board recovery data:", error); } }
      if (legacyValue) window.localStorage.removeItem(legacyKey);
    }
    const legacyTheme = window.localStorage.getItem("luno-theme");
    const savedTheme = (window.localStorage.getItem("lnk-theme") ?? legacyTheme) === "dark" ? "dark" : "light";
    if (legacyTheme) window.localStorage.removeItem("luno-theme");
    try { window.localStorage.setItem("lnk-theme", savedTheme); } catch (error) { console.warn("Could not save theme preference:", error); }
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
          .abortSignal(AbortSignal.timeout(60000))
          .maybeSingle();

        if (!active) return;
        if (queryError) throw queryError;

      if (cloudBoard?.scene && Array.isArray(cloudBoard.scene.elements)) {
        const restoredScene = await restoreCloudScene(cloudBoard.scene, supabase);
        sceneRef.current = restoredScene;
        setInitialData(restoredScene);
        const cloudName = (cloudBoard.board_name || "Моё пространство").trim();
        boardNameRef.current = cloudName;
        setBoardName(cloudName);
        setNameDraft(cloudName);
        // Do not synchronously serialize a potentially huge cloud scene during startup.
        try { window.localStorage.setItem(BOARD_NAME_KEY, cloudName); } catch { /* cloud copy remains authoritative */ }
      } else {
        let localScene = EMPTY_SCENE;
        let localName = window.localStorage.getItem(BOARD_NAME_KEY)?.trim() || "Моё пространство";
        try { const snapshot = await readLocalScene(); if (snapshot?.scene && Array.isArray(snapshot.scene.elements)) { localScene = snapshot.scene; localName = snapshot.name || localName; } else { const raw = window.localStorage.getItem(STORAGE_KEY) || window.localStorage.getItem(LEGACY_STORAGE_KEY); if (raw) { const parsed = JSON.parse(raw); if (Array.isArray(parsed.elements)) localScene = parsed; } } } catch (error) { console.warn("Could not read local board recovery snapshot:", error); }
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
        console.error("lnk board initialization failed:", error);
        const failure = error && typeof error === "object" ? error as {
          message?: string; code?: string; details?: string; hint?: string;
        } : null;
        const detail = [
          failure?.message,
          failure?.details,
          failure?.hint,
          failure?.code,
          error instanceof Error ? error.message : typeof error === "string" ? error : "",
        ].filter(Boolean).join(" ");
        const missingBoardSetup = /user_boards|PGRST205|schema cache|42P01|does not exist|could not find the table/i.test(detail);
        const requestTimedOut = /AbortError|operation was aborted|request was aborted|timeout/i.test(detail);
        console.error("lnk board load diagnostic:", { code: failure?.code, message: failure?.message, details: failure?.details, hint: failure?.hint });
        if (active) {
          setLoadError(missingBoardSetup
            ? "В базе Supabase не найдена таблица user_boards. Открой Supabase → SQL Editor, выполни файл supabase/migrations/20261212110000_user_boards.sql из репозитория и обнови страницу. Данные доски не изменены."
            : requestTimedOut
              ? "Supabase не ответил за отведённое время. Мы увеличили время ожидания загрузки доски до 60 секунд. Проверь статус проекта Supabase и подключение, затем попробуй ещё раз. Данные не изменены."
              : detail
                ? `Не удалось загрузить доску: ${detail}. Проверь Supabase URL/ключи, интернет и авторизацию. Данные не изменены.`
                : "Не удалось открыть доску. Проверь подключение к Supabase и авторизацию, затем обнови страницу. Данные не изменены.");
        }
      }
    };
    void loadBoard();

    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (active && event === "SIGNED_OUT") router.replace("/login?next=/board");
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();

      // Flush the latest scene before leaving the board. Previously both
      // debounce timers were cancelled here, silently discarding recent edits.
      if (saveTimer.current) clearTimeout(saveTimer.current);
      if (localSaveTimer.current) clearTimeout(localSaveTimer.current);
      try {
        void writeLocalScene(sceneRef.current, boardNameRef.current).catch((error) => console.warn("lnk IndexedDB recovery save failed:", error));
        window.localStorage.setItem(BOARD_NAME_KEY, boardNameRef.current);
      } catch (error) {
        console.warn("lnk board recovery snapshot could not be flushed:", error);
      }
      if (userIdRef.current) {
        void persistBoard(sceneRef.current, boardNameRef.current).catch((error) => {
          console.error("Final board save failed; local recovery snapshot was retained:", error);
        });
      }
    };
  }, [router, persistBoard]);

  const flushBoardSave = useCallback(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    if (localSaveTimer.current) clearTimeout(localSaveTimer.current);
    try {
      void writeLocalScene(sceneRef.current, boardNameRef.current).catch((error) => console.warn("lnk IndexedDB recovery save failed:", error));
      window.localStorage.setItem(BOARD_NAME_KEY, boardNameRef.current);
    } catch (error) {
      console.warn("lnk board recovery snapshot could not be flushed:", error);
    }
    if (userIdRef.current && ready) {
      void persistBoard(sceneRef.current, boardNameRef.current).catch((error) => {
        console.error("Board save on page hide failed:", error);
      });
    }
  }, [persistBoard, ready]);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") flushBoardSave();
    };
    window.addEventListener("pagehide", flushBoardSave);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("pagehide", flushBoardSave);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [flushBoardSave]);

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
        void writeLocalScene(sceneRef.current, boardNameRef.current).catch((error) => console.warn("lnk IndexedDB recovery save failed:", error));
        window.localStorage.setItem(BOARD_NAME_KEY, boardNameRef.current);
      } catch (error) {
        console.warn("lnk local recovery copy could not be updated:", error);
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
    const root = document.querySelector(".lnk-board-canvas");
    if (!root) return;

    const installCardTool = () => {
      const toolbar = root.querySelector(".App-toolbar");
      if (!toolbar || toolbar.querySelector(".lnk-board-toolbar-card")) return;
      const firstTool = toolbar.querySelector(".ToolIcon");
      if (!firstTool) return;

      // Excalidraw's toolbar is a column containing a dedicated horizontal
      // Stack.Row. Find that row instead of appending to the column root.
      let row: HTMLElement | null = firstTool.parentElement as HTMLElement | null;
      while (row && row !== toolbar) {
        const toolChildren = Array.from(row.children).filter((child) =>
          (child as HTMLElement).matches(".ToolIcon") ||
          (child as HTMLElement).querySelector(".ToolIcon"),
        );
        if (toolChildren.length >= 5) break;
        row = row.parentElement;
      }
      if (!row || row === toolbar) return;

      const button = document.createElement("button");
      button.type = "button";
      button.className = "ToolIcon lnk-board-toolbar-card";
      button.setAttribute("aria-label", "Добавить карточку");
      button.setAttribute("title", "Добавить карточку");
      button.innerHTML = '<span class="ToolIcon__icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h6"/></svg></span>';
      button.addEventListener("click", () => { void addBoardCard(); });
      row.appendChild(button);
    };

    const removeUnwantedControls = () => {
      installCardTool();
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
    try { window.localStorage.setItem(BOARD_NAME_KEY, next); } catch (error) { console.warn("Could not save local board name:", error); }
    setEditingName(false);
    await persistBoard(sceneRef.current, next);
  }

  function toggleTheme() {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try { window.localStorage.setItem("lnk-theme", next); } catch (error) { console.warn("Could not save theme preference:", error); }
  }

  async function addBoardCard() {
    const api = excalidrawApiRef.current;
    if (!api) return;
    try {
      const { convertToExcalidrawElements } = await import("luno-canvas");
      const state = api.getAppState();
      const zoom = Math.max(state.zoom?.value ?? 1, 0.01);
      const x = -(state.scrollX ?? 0) + (state.width ?? 800) / (2 * zoom) - 130;
      const y = -(state.scrollY ?? 0) + (state.height ?? 600) / (2 * zoom) - 90;
      const groupId = crypto.randomUUID();
      // Background and text are regular canvas elements, so they scale together.
      const card = convertToExcalidrawElements([
        {
          type: "rectangle",
          x, y,
          width: 260,
          height: 180,
          backgroundColor: "#D1D6D9",
          strokeColor: "#8299A8",
          fillStyle: "solid",
          strokeWidth: 1,
          groupIds: [groupId],
        },
        {
          type: "text",
          x: x + 18,
          y: y + 18,
          width: 224,
          text: "Новая карточка",
          fontSize: 20,
          fontFamily: 1,
          textAlign: "left",
          verticalAlign: "top",
          strokeColor: "#202427",
          groupIds: [groupId],
        },
      ]);
      api.updateScene({ elements: [...api.getSceneElements(), ...card] });
    } catch (error) {
      console.error("lnk board card could not be added:", error);
    }
  }


  if (loadError) {
    return <main className="lnk-board-page"><div className="lnk-board-loading" role="alert">{loadError}</div></main>;
  }
  if (!authorized) {
    return <main className="lnk-board-page"><div className="lnk-board-loading"><LoaderCircle className="auth-spinner" size={18} /> Проверяем вход в lnk…</div></main>;
  }

  return (
    <main className="lnk-board-page">
      <header className="lnk-board-header">
        <div className="lnk-board-brand-area">
          <Link className="lnk-board-brand lnk-wordmark" href="/select" aria-label="К выбору раздела">lnk67</Link>
          <span className="lnk-board-divider" aria-hidden="true" />
          <div className="lnk-board-title">
            {editingName ? (
              <form className="lnk-board-name-form" onSubmit={(event) => { event.preventDefault(); void commitBoardName(); }}>
                <input aria-label="Название холста" autoFocus maxLength={60} value={nameDraft} onChange={(event) => setNameDraft(event.target.value)} />
                <button type="submit" aria-label="Сохранить название"><Check size={14} /></button>
                <button type="button" aria-label="Отменить переименование" onClick={() => { setNameDraft(boardName); setEditingName(false); }}><X size={14} /></button>
              </form>
            ) : (
              <button className="lnk-board-name-edit" type="button" onClick={() => { setNameDraft(boardName); setEditingName(true); }} title="Переименовать холст">
                <strong>{boardName}</strong><Pencil size={12} />
              </button>
            )}
            <small>Бесконечный холст</small>
          </div>
        </div>
        <div className="lnk-board-controls">
          <span className={"lnk-board-sync is-" + syncState} role="status" aria-live="polite">{syncState === "saving" ? "Сохраняем…" : syncState === "error" ? "Ошибка сохранения" : "Сохранено"}</span>
          {syncState === "error" && <button className="lnk-board-sync-retry" type="button" onClick={() => { void persistBoard(sceneRef.current, boardNameRef.current).catch(() => {}); }}>Повторить</button>}
          <Controls languageOnly/><button className="lnk-board-theme" onClick={toggleTheme} aria-label="Переключить тему">
            {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
          </button>
          <button className="lnk-board-back lnk-board-logout" onClick={async () => {
            await getSupabaseBrowserClient()?.auth.signOut();
            router.replace("/login");
          }}>Выйти</button>
          <Link className="lnk-board-back lnk-board-home" href="/select"><ArrowLeft size={14} /> Назад</Link>
        </div>
      </header>
      <section className="lnk-board-canvas" aria-label="Рабочее пространство lnk">
        {ready && <CanvasEditor
          initialData={initialData}
          onChange={handleChange}
          theme={theme}
          name="lnk67"
          langCode={locale === "en" ? "en-US" : "ru-RU"}
          validateEmbeddable={validateBoardEmbed}
          excalidrawAPI={(api: any) => { excalidrawApiRef.current = api; }}
          renderTopRightUI={(isMobile: boolean, appState: any) => (
            <BoardMiniMap isMobile={isMobile} appState={appState} apiRef={excalidrawApiRef} />
          )}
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
