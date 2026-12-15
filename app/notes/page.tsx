"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft, ArrowDownToLine, FilePlus2, FileText, FileUp, LockKeyhole, LockOpen,
  Search, Trash2, X, Check, LoaderCircle, Sun, Moon, Bold, Italic, Underline as UnderlineIcon, List, ListOrdered, ImagePlus, Paperclip, Star, Pin, RotateCcw, Folder, Plus, Pencil, Link2, History
} from "lucide-react";
import { getSupabaseBrowserClient } from "../../lib/supabase/client";
import { Controls } from "../../components/Frame";
import { useLanguage } from "../../components/LanguageProvider";
import "./notes.css";

type NoteRow = {
  id: string;
  user_id: string;
  title: string;
  content: string;
  is_encrypted: boolean;
  encryption_salt: string | null;
  encryption_iv: string | null;
  created_at: string;
  updated_at: string;
  attachments?: NoteAttachment[] | null;
  folder_id?: string | null;
  is_favorite?: boolean;
  is_pinned?: boolean;
  deleted_at?: string | null;
};

type NoteDraft = { id: string; title: string; content: string; is_encrypted: boolean };
type NoteAttachment = { name: string; path: string; type: string; size: number; uploaded_at?: string; deleted_at?: string | null };
type NoteView = "all" | "favorites" | "trash";
type NoteFolder = { id: string; user_id: string; name: string; created_at: string; updated_at: string };
type NoteVersion = { id: string; note_id: string; user_id: string; title: string; content: string; is_encrypted: boolean; encryption_salt: string | null; encryption_iv: string | null; created_at: string };
const encoder = new TextEncoder();
const decoder = new TextDecoder();

function bytesToBase64(bytes: Uint8Array) {
  let binary = "";
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary);
}
function base64ToBytes(value: string) {
  const binary = atob(value);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}
async function deriveKey(password: string, salt: Uint8Array) {
  const material = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: salt as BufferSource, iterations: 310000, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
async function encryptNote(title: string, content: string, password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt);
  const payload = encoder.encode(JSON.stringify({ title, content }));
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, payload);
  return { content: bytesToBase64(new Uint8Array(encrypted)), encryption_salt: bytesToBase64(salt), encryption_iv: bytesToBase64(iv) };
}
async function decryptNote(note: NoteRow, password: string) {
  if (!note.encryption_salt || !note.encryption_iv) throw new Error("У этой заметки отсутствуют данные шифрования.");
  const salt = base64ToBytes(note.encryption_salt);
  const iv = base64ToBytes(note.encryption_iv);
  const key = await deriveKey(password, salt);
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, base64ToBytes(note.content));
  return JSON.parse(decoder.decode(plain)) as { title: string; content: string };
}

function sanitizeNoteHtml(value: string) {
  const parsed = new DOMParser().parseFromString(value, "text/html");
  const cleanTags = new Set(["P", "BR", "B", "STRONG", "I", "EM", "U", "UL", "OL", "LI", "BLOCKQUOTE", "CODE", "H1", "H2", "H3", "A"]);
  const dropTags = new Set(["SCRIPT", "STYLE", "IFRAME", "OBJECT", "SVG", "MATH", "FORM"]);
  const copy = (source: Node, target: Node) => {
    for (const child of Array.from(source.childNodes)) {
      if (child.nodeType === Node.TEXT_NODE) { target.appendChild(document.createTextNode(child.textContent || "")); continue; }
      if (!(child instanceof Element)) continue;
      if (dropTags.has(child.tagName)) continue;
      const tag = child.tagName;
      const element = cleanTags.has(tag) ? document.createElement(tag.toLowerCase()) : document.createDocumentFragment();
      if (tag === "A" && element instanceof HTMLAnchorElement) {
        const href = child.getAttribute("href") || "";
        try {
          const parsedUrl = new URL(href, window.location.origin);
          if (href.startsWith("#lnk-note:") || href.startsWith("#luno-note:")) element.setAttribute("href", href);
          else if (["http:", "https:", "mailto:"].includes(parsedUrl.protocol)) element.href = parsedUrl.href;
          element.rel = "noopener noreferrer";
          element.target = "_blank";
        } catch { /* omit unsafe link targets */ }
      }
      copy(child, element);
      target.appendChild(element);
    }
  };
  const result = document.createElement("div");
  copy(parsed.body, result);
  return result.innerHTML;
}

function downloadFile(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function markdownToHtml(markdown: string) {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const output: string[] = [];
  let list: "ul" | "ol" | null = null;
  let paragraph: string[] = [];
  const inline = (value: string) => escapeHtml(value)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/__([^_]+)__/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/_([^_]+)_/g, "<em>$1</em>")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2">$1</a>');
  const flushParagraph = () => {
    if (paragraph.length) { output.push("<p>" + inline(paragraph.join(" ")) + "</p>"); paragraph = []; }
  };
  const closeList = () => { if (list) { output.push("</" + list + ">"); list = null; } };
  for (const line of lines) {
    const heading = /^(#{1,3})\s+(.+)$/.exec(line);
    const bullet = /^\s*[-*+]\s+(.+)$/.exec(line);
    const numbered = /^\s*\d+[.)]\s+(.+)$/.exec(line);
    if (!line.trim()) { flushParagraph(); closeList(); continue; }
    if (heading) { flushParagraph(); closeList(); const level = heading[1].length; output.push("<h" + level + ">" + inline(heading[2]) + "</h" + level + ">"); continue; }
    if (bullet || numbered) {
      flushParagraph();
      const nextList = bullet ? "ul" : "ol";
      if (list !== nextList) { closeList(); list = nextList; output.push("<" + list + ">"); }
      output.push("<li>" + inline((bullet || numbered)![1]) + "</li>");
      continue;
    }
    const quote = /^>\s?(.*)$/.exec(line);
    if (quote) { flushParagraph(); closeList(); output.push("<blockquote>" + inline(quote[1]) + "</blockquote>"); continue; }
    closeList(); paragraph.push(line.trim());
  }
  flushParagraph(); closeList();
  return output.join("");
}

export default function NotesPage() {
  const { locale } = useLanguage();
  const [notes, setNotes] = useState<NoteRow[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileNoteListOpen, setMobileNoteListOpen] = useState(true);
  const [internalLinkQuery, setInternalLinkQuery] = useState<string | null>(null);
  const pendingLinkRangeRef = useRef<Range | null>(null);
  const selectedIdRef = useRef<string | null>(selectedId);
  selectedIdRef.current = selectedId;
  const [draft, setDraft] = useState<NoteDraft | null>(null);
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveState, setSaveState] = useState<"saved" | "unsaved" | "saving" | "error" | "offline">("saved");
  const dirtyRef = useRef(false);
  const saveRunningRef = useRef(false);
  const saveQueuedRef = useRef(false);
  const pendingNavigationRef = useRef<(() => void) | null>(null);
  const skipOpenIdRef = useRef<string | null>(null);
  const [search, setSearch] = useState("");
  const [noteView, setNoteView] = useState<NoteView>("all");
  const [folders, setFolders] = useState<NoteFolder[]>([]);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [versions, setVersions] = useState<NoteVersion[]>([]);
  const [error, setError] = useState("");
  const [password, setPassword] = useState("");
  const [unlockedPassword, setUnlockedPassword] = useState("");
  const [passwordMode, setPasswordMode] = useState<"encrypt" | "unlock" | null>(null);
  const [busy, setBusy] = useState(false);
  const [clearingTrash, setClearingTrash] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [attachments, setAttachments] = useState<NoteAttachment[]>([]);
  const [attachmentUrls, setAttachmentUrls] = useState<Record<string, string>>({});
  const imageInput = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const importInput = useRef<HTMLInputElement>(null);
  const editorRef = useRef<HTMLDivElement>(null);

  const supabase = getSupabaseBrowserClient();

  const loadNotes = useCallback(async () => {
    if (!supabase) { setError("Supabase ещё не настроен. Проверь переменные окружения сайта."); setLoading(false); return; }
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError || !sessionData.session) { window.location.replace("/login?next=/notes"); return; }
    const { data, error: queryError } = await supabase.from("user_notes").select("*").order("updated_at", { ascending: false });
    if (queryError) { setError(queryError.message.includes("user_notes") ? "Таблица заметок ещё не создана. Выполни SQL из файла supabase-notes.sql в Supabase." : queryError.message); setLoading(false); return; }
    const rows = (data || []) as NoteRow[];
    setNotes(rows);
    const folderResult = await supabase.from("user_note_folders").select("*").order("name", { ascending: true });
    if (!folderResult.error) setFolders((folderResult.data || []) as NoteFolder[]);
    const requestedId = new URLSearchParams(window.location.search).get("note");
    const requestedNote = rows.find((note) => note.id === requestedId);
    if (requestedNote?.deleted_at) setNoteView("trash");
    if (requestedNote) setSelectedId(requestedNote.id);
    else if (rows.length) setSelectedId((current) => current || rows.find((note) => !note.deleted_at)?.id || rows[0].id);
    setAuthorized(true);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    const legacyTheme = window.localStorage.getItem("luno-theme");
    const saved = window.localStorage.getItem("lnk-theme") ?? legacyTheme;
    if (legacyTheme) window.localStorage.removeItem("luno-theme");
    if (saved) { try { window.localStorage.setItem("lnk-theme", saved); } catch (error) { console.warn("Could not migrate theme preference:", error); } }
    const initialTheme = saved === "dark" ? "dark" : "light";
    document.documentElement.dataset.theme = initialTheme;
    setTheme(initialTheme);
    void loadNotes();
  }, [loadNotes]);

  const selectedNote = useMemo(() => notes.find((note) => note.id === selectedId) || null, [notes, selectedId]);
  const visibleAttachments = useMemo(() => attachments.filter((item) => !item.deleted_at), [attachments]);
  const linkSuggestions = useMemo(() => {
    if (internalLinkQuery === null) return [];
    const query = internalLinkQuery.trim().toLocaleLowerCase("ru");
    return notes.filter((note) => !note.deleted_at && !note.is_encrypted && (note.title || "").toLocaleLowerCase("ru").includes(query)).slice(0, 8);
  }, [notes, internalLinkQuery]);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || !draft || editor === document.activeElement) return;
    const safeContent = sanitizeNoteHtml(draft.content);
    if (editor.innerHTML !== safeContent) editor.innerHTML = safeContent;
  }, [draft?.id, draft?.content]);

  function openNote(note: NoteRow) {
    if (note.id === selectedIdRef.current && draft?.id === note.id) {
      setMobileNoteListOpen(false);
      return;
    }
    dirtyRef.current = false;
    setSaveState("saved");
    setUnlockedPassword("");
    pendingLinkRangeRef.current = null;
    setInternalLinkQuery(null);
    setAttachments(Array.isArray(note.attachments) ? note.attachments : []);
    setSelectedId(note.id);
    setMobileNoteListOpen(false);
    setError("");
    if (note.is_encrypted) {
      setDraft({ id: note.id, title: "Зашифрованная заметка", content: "", is_encrypted: true });
    } else {
      setDraft({ id: note.id, title: note.title, content: note.content, is_encrypted: false });
    }
  }

  useEffect(() => {
    if (!selectedNote) {
      if (!selectedId) setDraft(null);
      return;
    }
    if (skipOpenIdRef.current === selectedId) {
      skipOpenIdRef.current = null;
      return;
    }
    openNote(selectedNote);
    // Keep the editor in sync when the selected record changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  function changeNoteView(view: NoteView) {
    runAfterSave(() => {
      setNoteView(view);
      setSelectedFolderId(null);
      const candidates = notes.filter((note) => view === "trash" ? Boolean(note.deleted_at) : !note.deleted_at && (view !== "favorites" || note.is_favorite))
        .sort((left, right) => Number(Boolean(right.is_pinned)) - Number(Boolean(left.is_pinned)) || new Date(right.updated_at).getTime() - new Date(left.updated_at).getTime());
      if (candidates[0]) openNote(candidates[0]);
      else { setSelectedId(null); setDraft(null); setAttachments([]); setMobileNoteListOpen(true); }
    });
  }

  async function createFolder() {
    if (!supabase) return;
    const name = window.prompt("Название папки")?.trim();
    if (!name) return;
    const { data, error: insertError } = await supabase.from("user_note_folders").insert({ name }).select("*").single();
    if (insertError) { setError(insertError.message); return; }
    setFolders((current) => [...current, data as NoteFolder].sort((a, b) => a.name.localeCompare(b.name, "ru")));
  }
  async function renameFolder(folder: NoteFolder) {
    if (!supabase) return;
    const name = window.prompt("Новое название папки", folder.name)?.trim();
    if (!name || name === folder.name) return;
    const { data, error: updateError } = await supabase.from("user_note_folders").update({ name, updated_at: new Date().toISOString() }).eq("id", folder.id).select("*").single();
    if (updateError) { setError(updateError.message); return; }
    setFolders((current) => current.map((item) => item.id === folder.id ? data as NoteFolder : item).sort((a, b) => a.name.localeCompare(b.name, "ru")));
  }
  async function deleteFolder(folder: NoteFolder) {
    if (!supabase || !window.confirm("Удалить папку «" + folder.name + "»? Заметки останутся без папки.")) return;
    const { error: deleteError } = await supabase.from("user_note_folders").delete().eq("id", folder.id);
    if (deleteError) { setError(deleteError.message); return; }
    setFolders((current) => current.filter((item) => item.id !== folder.id));
    setNotes((current) => current.map((note) => note.folder_id === folder.id ? { ...note, folder_id: null } : note));
    if (selectedFolderId === folder.id) setSelectedFolderId(null);
  }
  function openFolder(folderId: string) {
    runAfterSave(() => {
      setNoteView("all");
      setSelectedFolderId(folderId);
      const first = notes.filter((note) => !note.deleted_at && note.folder_id === folderId).sort((a, b) => Number(Boolean(b.is_pinned)) - Number(Boolean(a.is_pinned)))[0];
      if (first) openNote(first);
      else { setSelectedId(null); setDraft(null); setAttachments([]); setMobileNoteListOpen(true); }
    });
  }
  async function moveSelectedNote(folderId: string | null) {
    if (!supabase || !selectedNote || selectedNote.deleted_at) return;
    const { data, error: updateError } = await supabase.from("user_notes").update({ folder_id: folderId }).eq("id", selectedNote.id).select("*").single();
    if (updateError) { setError(updateError.message); return; }
    const row = data as NoteRow;
    setNotes((current) => current.map((note) => note.id === row.id ? row : note));
  }

  function createNote() {
    runAfterSave(() => {
      dirtyRef.current = false;
      setPasswordMode(null);
      setPassword("");
      setUnlockedPassword("");
      pendingLinkRangeRef.current = null;
      setInternalLinkQuery(null);
      setSaveState("saved");
      const id = "draft-" + crypto.randomUUID();
      setSelectedId(id);
      setMobileNoteListOpen(false);
      setDraft({ id, title: "", content: "", is_encrypted: false });
      setAttachments([]);
      setError("");
    });
  }

  const createActionRef = useRef<() => void>(() => {});
  createActionRef.current = createNote;

  async function saveNote() {
    if (!supabase || !draft) return;
    if (!draft.title.trim() && !draft.content.trim()) { setError("Добавь заголовок или текст заметки."); return; }
    if (saveRunningRef.current) { saveQueuedRef.current = true; return; }
    saveRunningRef.current = true;
    const snapshot = draft;
    const safeContent = sanitizeNoteHtml(snapshot.content);
    dirtyRef.current = false;
    setSaving(true); setSaveState("saving"); setError("");
    try {
      const isNew = snapshot.id.startsWith("draft-");
      let payload: Record<string, unknown> = {
        title: snapshot.title.trim() || "Без названия",
        content: safeContent,
        is_encrypted: false,
        encryption_salt: null,
        encryption_iv: null,
        updated_at: new Date().toISOString(),
        attachments,
        folder_id: snapshot.id.startsWith("draft-") ? selectedFolderId : selectedNote?.folder_id || null,
      };
      if (snapshot.is_encrypted) {
        if (!unlockedPassword) throw new Error("Открой заметку паролем перед сохранением.");
        const encrypted = await encryptNote(snapshot.title, safeContent, unlockedPassword);
        payload = {
          title: "Зашифрованная заметка",
          content: encrypted.content,
          is_encrypted: true,
          encryption_salt: encrypted.encryption_salt,
          encryption_iv: encrypted.encryption_iv,
          updated_at: new Date().toISOString(),
          folder_id: snapshot.id.startsWith("draft-") ? selectedFolderId : selectedNote?.folder_id || null,
        };
      }
      const result = isNew
        ? await supabase.from("user_notes").insert(payload).select("*").single()
        : await supabase.from("user_notes").update(payload).eq("id", snapshot.id).eq("updated_at", selectedNote?.updated_at || "").select("*").single();
      if (result.error?.code === "PGRST116") throw new Error("Эта заметка изменилась в другом окне. Обнови страницу и сохрани изменения ещё раз.");
      if (result.error) throw result.error;
      const row = result.data as NoteRow;
      if (!pendingNavigationRef.current) setAttachments(Array.isArray(row.attachments) ? row.attachments : []);
      setNotes((current) => [row, ...current.filter((item) => item.id !== row.id)]);
      if (isNew && !pendingNavigationRef.current) skipOpenIdRef.current = row.id;
      if (!pendingNavigationRef.current) setSelectedId(row.id);
      setDraft((current) => current && current.id === snapshot.id ? {
        id: row.id,
        title: current.content === snapshot.content && current.title === snapshot.title ? (row.is_encrypted ? current.title : row.title) : current.title,
        content: current.content === snapshot.content ? safeContent : current.content,
        is_encrypted: row.is_encrypted,
      } : current);
      if (!dirtyRef.current) setSaveState("saved");
    } catch (caught) {
      dirtyRef.current = true;
      setSaveState(typeof navigator !== "undefined" && !navigator.onLine ? "offline" : "error");
      setError(caught instanceof Error ? caught.message : "Не удалось сохранить заметку.");
    } finally {
      setSaving(false);
      saveRunningRef.current = false;
      if (saveQueuedRef.current) {
        saveQueuedRef.current = false;
        window.setTimeout(() => { void saveActionRef.current(); }, 0);
      } else if (!dirtyRef.current && pendingNavigationRef.current) {
        const navigate = pendingNavigationRef.current;
        pendingNavigationRef.current = null;
        navigate();
      }
    }
  }

  const saveActionRef = useRef<() => Promise<void>>(async () => {});
  saveActionRef.current = saveNote;

  function runAfterSave(action: () => void) {
    const isEmptyNewDraft = draft?.id.startsWith("draft-") && !draft.title.trim() && !draft.content.trim();
    if (isEmptyNewDraft) {
      dirtyRef.current = false;
      pendingNavigationRef.current = null;
      action();
      return;
    }
    if (!dirtyRef.current && !saveRunningRef.current) {
      action();
      return;
    }
    pendingNavigationRef.current = action;
    if (dirtyRef.current && !saveRunningRef.current) void saveActionRef.current();
  }

  useEffect(() => {
    if (!draft || !dirtyRef.current) return;
    const timer = window.setTimeout(() => { void saveActionRef.current(); }, 800);
    return () => window.clearTimeout(timer);
  }, [draft]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey) return;
      const key = event.key.toLowerCase();
      if (key === "s") { event.preventDefault(); void saveActionRef.current(); return; }
      if (key === "n") { event.preventDefault(); createActionRef.current(); return; }
      if (editorRef.current && editorRef.current.contains(document.activeElement)) {
        if (key === "k") {
          event.preventDefault();
          const selectedText = window.getSelection()?.toString() || "";
          const value = window.prompt("Адрес ссылки (https:// или mailto:)", selectedText.startsWith("http") ? selectedText : "https://");
          if (!value) return;
          try {
            const url = new URL(value.trim());
            if (!["http:", "https:", "mailto:"].includes(url.protocol)) throw new Error("unsupported");
            document.execCommand("createLink", false, url.href);
            dirtyRef.current = true;
            setSaveState(navigator.onLine ? "unsaved" : "offline");
            setDraft((current) => current && editorRef.current ? { ...current, content: editorRef.current.innerHTML } : current);
          } catch {
            setError("Ссылка должна начинаться с https://, http:// или mailto:.");
          }
          return;
        }
        const commands: Record<string, string> = { b: "bold", i: "italic", u: "underline" };
        if (commands[key]) {
          event.preventDefault();
          document.execCommand(commands[key], false);
          dirtyRef.current = true;
          setSaveState(navigator.onLine ? "unsaved" : "offline");
          setDraft((current) => current && editorRef.current ? { ...current, content: editorRef.current.innerHTML } : current);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    const handleOnline = () => { if (dirtyRef.current) { setSaveState("unsaved"); void saveActionRef.current(); } };
    const handleOffline = () => { if (dirtyRef.current) setSaveState("offline"); };
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!dirtyRef.current && !saveRunningRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, []);

  async function toggleNoteFlag(flag: "is_favorite" | "is_pinned") {
    if (!supabase || !selectedNote || selectedNote.deleted_at) return;
    const { data, error: updateError } = await supabase.from("user_notes").update({ [flag]: !selectedNote[flag] }).eq("id", selectedNote.id).select("*").single();
    if (updateError) { setError(updateError.message.includes(flag) ? "Примени миграцию заметок из supabase/migrations." : updateError.message); return; }
    const row = data as NoteRow;
    setNotes((current) => current.map((note) => note.id === row.id ? row : note));
  }
  async function removeNote() {
    if (!supabase || !selectedNote) return;
    if (noteView === "trash") { await deleteNotePermanently(); return; }
    if (!window.confirm("Переместить заметку в корзину?")) return;
    const { data, error: updateError } = await supabase.from("user_notes").update({ deleted_at: new Date().toISOString() }).eq("id", selectedNote.id).select("*").single();
    if (updateError) { setError(updateError.message.includes("deleted_at") ? "Примени миграцию заметок из supabase/migrations." : updateError.message); return; }
    const row = data as NoteRow;
    const remaining = notes.filter((note) => note.id !== row.id && !note.deleted_at);
    setNotes((current) => current.map((note) => note.id === row.id ? row : note));
    setSelectedId(remaining[0]?.id || null);
    if (!remaining.length) setDraft(null);
  }
  async function emptyTrash() {
    if (!supabase) return;
    const trashed = notes.filter((note) => Boolean(note.deleted_at));
    if (!trashed.length) return;
    const countLabel = trashed.length === 1 ? "1 заметку" : trashed.length + " заметок";
    if (!window.confirm("Удалить навсегда " + countLabel + " из корзины? Восстановить их будет нельзя.")) return;

    setClearingTrash(true);
    setError("");
    try {
      const ids = trashed.map((note) => note.id);
      const { data: deletedRows, error: deleteError } = await supabase.from("user_notes")
        .delete()
        .in("id", ids)
        .not("deleted_at", "is", null)
        .select("id");
      if (deleteError) throw deleteError;

      const deletedIds = new Set((deletedRows || []).map((row) => row.id as string));
      if (!deletedIds.size) {
        setError("Корзина уже изменилась в другом окне. Обнови страницу.");
        return;
      }

      const paths = [...new Set(trashed
        .filter((note) => deletedIds.has(note.id))
        .flatMap((note) => Array.isArray(note.attachments) ? note.attachments.map((item) => item.path) : [])
        .filter((path): path is string => typeof path === "string" && path.length > 0))];
      setNotes((current) => current.filter((note) => !deletedIds.has(note.id)));
      if (selectedIdRef.current && deletedIds.has(selectedIdRef.current)) {
        dirtyRef.current = false;
        setDraft(null);
        setAttachments([]);
        setSelectedId(null);
        setMobileNoteListOpen(true);
      }

      let cleanupFailed = false;
      for (const path of paths) {
        const { data: references, error: referenceError } = await supabase.from("user_notes")
          .select("id")
          .contains("attachments", [{ path }])
          .limit(1);
        if (referenceError) { cleanupFailed = true; continue; }
        if ((references || []).length) continue;
        const { error: storageError } = await supabase.storage.from("note-attachments").remove([path]);
        if (storageError) cleanupFailed = true;
      }
      if (cleanupFailed) setError("Корзина очищена; часть вложений оставлена в хранилище, чтобы не удалить файлы, используемые другими заметками.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Не удалось очистить корзину.");
    } finally {
      setClearingTrash(false);
    }
  }
  function requestEmptyTrash() {
    runAfterSave(() => { void emptyTrash(); });
  }
  function requestRemoveNote() {
    runAfterSave(() => { void removeNote(); });
  }
  async function restoreNote() {
    if (!supabase || !selectedNote || !selectedNote.deleted_at) return;
    const { data, error: updateError } = await supabase.from("user_notes").update({ deleted_at: null }).eq("id", selectedNote.id).select("*").single();
    if (updateError) { setError(updateError.message); return; }
    const row = data as NoteRow;
    setNotes((current) => current.map((note) => note.id === row.id ? row : note));
    setNoteView("all");
    setSelectedId(row.id);
  }
  async function deleteNotePermanently() {
    if (!supabase || !selectedNote || !selectedNote.deleted_at || !window.confirm("Удалить заметку и вложения навсегда?")) return;
    const { error: deleteError } = await supabase.from("user_notes").delete().eq("id", selectedNote.id);
    if (deleteError) { setError(deleteError.message); return; }
    const filePaths = Array.isArray(selectedNote.attachments) ? selectedNote.attachments.map((item) => item.path) : [];
    const orphanedPaths: string[] = [];
    for (const path of filePaths) {
      const { data: references, error: referenceError } = await supabase.from("user_notes")
        .select("id")
        .contains("attachments", [{ path }])
        .limit(1);
      if (referenceError) { orphanedPaths.push(path); continue; }
      if ((references || []).length) continue;
      const { error: storageError } = await supabase.storage.from("note-attachments").remove([path]);
      if (storageError) orphanedPaths.push(path);
    }
    if (orphanedPaths.length) setError("Заметка удалена; часть вложений оставлена в хранилище, чтобы не удалить файлы с другими ссылками или из-за ошибки доступа.");
    const remaining = notes.filter((note) => note.id !== selectedNote.id && note.deleted_at);
    setNotes((current) => current.filter((note) => note.id !== selectedNote.id));
    setSelectedId(remaining[0]?.id || null);
    if (!remaining.length) setDraft(null);
  }

  async function openHistory() {
    if (!supabase || !selectedNote) return;
    setHistoryLoading(true); setHistoryOpen(true); setError("");
    const { data, error: historyError } = await supabase.from("user_note_versions").select("*").eq("note_id", selectedNote.id).order("created_at", { ascending: false }).limit(30);
    setHistoryLoading(false);
    if (historyError) { setError(historyError.message.includes("user_note_versions") ? "История требует применения миграции supabase/migrations/20261212100000_note_history.sql." : historyError.message); return; }
    setVersions((data || []) as NoteVersion[]);
  }
  async function restoreVersion(version: NoteVersion) {
    if (!supabase || !selectedNote || !window.confirm("Восстановить эту версию? Текущее содержимое сохранится в истории.")) return;
    const { data, error: restoreError } = await supabase.from("user_notes").update({
      title: version.title, content: version.content, is_encrypted: version.is_encrypted,
      encryption_salt: version.encryption_salt, encryption_iv: version.encryption_iv,
      updated_at: new Date().toISOString(),
    }).eq("id", selectedNote.id).select("*").single();
    if (restoreError) { setError(restoreError.message); return; }
    const row = data as NoteRow;
    setNotes((current) => current.map((note) => note.id === row.id ? row : note));
    setUnlockedPassword("");
    setDraft({ id: row.id, title: row.is_encrypted ? "Зашифрованная заметка" : row.title, content: row.is_encrypted ? "" : row.content, is_encrypted: row.is_encrypted });
    setHistoryOpen(false);
    setSaveState("saved"); dirtyRef.current = false;
  }

  async function applyPassword() {
    if (!supabase || !selectedNote || !password.trim()) { setError("Введи пароль."); return; }
    setBusy(true); setError("");
    try {
      if (passwordMode === "unlock") {
        const value = await decryptNote(selectedNote, password);
        setDraft({ id: selectedNote.id, title: value.title, content: value.content, is_encrypted: true });
        setUnlockedPassword(password);
        setPasswordMode(null); setPassword("");
      } else if (passwordMode === "encrypt") {
        const source = draft;
        if (!source) return;
        const encrypted = await encryptNote(source.title, source.content, password);
        const { data, error: updateError } = await supabase.from("user_notes").update({
          title: "Зашифрованная заметка", content: encrypted.content, is_encrypted: true,
          encryption_salt: encrypted.encryption_salt, encryption_iv: encrypted.encryption_iv,
          updated_at: new Date().toISOString(),
        }).eq("id", source.id).select("*").single();
        if (updateError) throw updateError;
        const row = data as NoteRow;
        setNotes((current) => current.map((item) => item.id === row.id ? row : item));
        setDraft({ id: row.id, title: "Зашифрованная заметка", content: "", is_encrypted: true });
        setPasswordMode(null); setPassword("");
      }
    } catch {
      setError(passwordMode === "unlock" ? "Не удалось открыть заметку. Проверь пароль." : "Не удалось зашифровать заметку.");
    } finally { setBusy(false); }
  }

  async function disableEncryption() {
    if (!supabase || !selectedNote || !draft || !draft.is_encrypted) return;
    setSaving(true);
    const { data, error: updateError } = await supabase.from("user_notes").update({
      title: draft.title.trim() || "Без названия", content: draft.content, is_encrypted: false,
      encryption_salt: null, encryption_iv: null, updated_at: new Date().toISOString(),
    }).eq("id", selectedNote.id).select("*").single();
    setSaving(false);
    if (updateError) { setError(updateError.message); return; }
    const row = data as NoteRow;
    setNotes((current) => current.map((item) => item.id === row.id ? row : item));
    setDraft({ id: row.id, title: row.title, content: row.content, is_encrypted: false });
    setUnlockedPassword("");
  }


  async function importNotes(files: FileList | null) {
    if (!files?.length || !supabase) return;
    setBusy(true);
    setError("");
    let imported = 0;
    const failures: string[] = [];
    try {
      for (const file of Array.from(files)) {
        try {
          const extension = file.name.split(".").pop()?.toLowerCase() || "";
          const raw = await file.text();
          const baseTitle = file.name.replace(/\\.[^.]+$/, "").trim() || "Импортированная заметка";
          let title = baseTitle;
          let content = "";
          let encrypted: Record<string, unknown> | null = null;

          if (["md", "markdown"].includes(extension)) {
            const firstHeading = /^#\\s+(.+)$/m.exec(raw);
            title = firstHeading?.[1]?.trim() || baseTitle;
            content = markdownToHtml(raw.replace(/^#\\s+.+\\n+/, ""));
          } else if (extension === "txt") {
            content = raw.split(/\\r?\\n/).map((line) => line ? "<p>" + escapeHtml(line) + "</p>" : "<p><br></p>").join("");
          } else if (["html", "htm"].includes(extension)) {
            content = sanitizeNoteHtml(raw);
          } else if (extension === "json") {
            const parsed = JSON.parse(raw) as Record<string, unknown>;
            if ((parsed.format === "lnk67-encrypted-note" || parsed.format === "lnk-encrypted-note" || parsed.format === "luno-encrypted-note") && typeof parsed.content === "string" && typeof parsed.encryption_salt === "string" && typeof parsed.encryption_iv === "string") {
              encrypted = parsed;
              title = typeof parsed.title === "string" ? parsed.title : baseTitle;
            } else if (typeof parsed.title === "string" && typeof parsed.content === "string") {
              title = parsed.title || baseTitle;
              content = typeof parsed.content === "string" ? sanitizeNoteHtml(parsed.content) : "";
            } else {
              throw new Error("JSON не распознан как экспорт заметки lnk67.");
            }
          } else {
            throw new Error("Формат не поддерживается. Используй MD, TXT, HTML или JSON.");
          }

          const payload: {
            title: string;
            content: string;
            is_encrypted: boolean;
            encryption_salt: string | null;
            encryption_iv: string | null;
            folder_id: string | null;
            attachments: NoteAttachment[];
          } = encrypted ? {
            title: "Зашифрованная заметка",
            content: encrypted.content as string,
            is_encrypted: true,
            encryption_salt: encrypted.encryption_salt as string,
            encryption_iv: encrypted.encryption_iv as string,
            folder_id: selectedFolderId,
            attachments: [],
          } : {
            title,
            content,
            is_encrypted: false,
            encryption_salt: null,
            encryption_iv: null,
            folder_id: selectedFolderId,
            attachments: [],
          };
          // The database columns are nullable; generated Supabase types currently
          // incorrectly mark encryption_salt/encryption_iv as non-null strings.
          const { data, error: insertError } = await supabase.from("user_notes").insert(payload as never).select("*").single();
          if (insertError) throw insertError;
          const row = data as NoteRow;
          setNotes((current) => [row, ...current]);
          imported += 1;
        } catch (caught) {
          failures.push(file.name + ": " + (caught instanceof Error ? caught.message : "ошибка импорта"));
        }
      }
      if (imported > 0) {
        setNoteView("all");
        setSelectedFolderId(null);
        setError(failures.length ? "Импортировано: " + imported + ". Не удалось импортировать: " + failures.join("; ") : "Успешно импортировано заметок: " + imported);
      } else if (failures.length) {
        setError(failures.join("; "));
      }
    } finally {
      setBusy(false);
      if (importInput.current) importInput.current.value = "";
    }
  }

  function exportNote() {
    if (!selectedNote || !draft) return;
    const safeName = (draft.title || "lnk-note").replace(/[\\/:*?"<>|]+/g, "-").slice(0, 60);
    if (selectedNote.is_encrypted && !draft.content) {
      downloadFile(safeName + ".lnk67.json", JSON.stringify({
        format: "lnk67-encrypted-note", version: 1, title: selectedNote.title, content: selectedNote.content,
        encryption_salt: selectedNote.encryption_salt, encryption_iv: selectedNote.encryption_iv,
      }, null, 2), "application/json");
      return;
    }
    downloadFile(safeName + ".md", "# " + draft.title + "\n\n" + draft.content, "text/markdown;charset=utf-8");
  }

  const filteredNotes = notes
    .filter((note) => {
      const inView = noteView === "trash" ? Boolean(note.deleted_at) : !note.deleted_at && (noteView !== "favorites" || note.is_favorite) && (!selectedFolderId || note.folder_id === selectedFolderId);
      const matchesSearch = (note.is_encrypted ? "зашифрованная заметка" : note.title + " " + note.content.replace(/<[^>]*>/g, " ")).toLowerCase().includes(search.toLowerCase());
      return inView && matchesSearch;
    })
    .sort((a, b) => Number(Boolean(b.is_pinned)) - Number(Boolean(a.is_pinned)) || new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try { window.localStorage.setItem("lnk-theme", next); } catch (error) { console.warn("Could not save theme preference:", error); }
    window.localStorage.removeItem("luno-theme");
  }
  function createInternalLink() {
    const editor = editorRef.current;
    const selection = window.getSelection();
    const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
    if (!editor || !draft || draft.is_encrypted || !range || !editor.contains(range.startContainer)) {
      setError("Поставь курсор в заметку, затем выбери ссылку на другую заметку.");
      return;
    }
    const insertion = range.cloneRange();
    pendingLinkRangeRef.current = insertion;
    setInternalLinkQuery("");
    setError("");
    editor.focus();
  }
  function insertInternalLink(note: NoteRow) {
    const editor = editorRef.current;
    const range = pendingLinkRangeRef.current;
    if (!editor || !range || !editor.contains(range.commonAncestorContainer)) return;
    const link = document.createElement("a");
    link.href = "#lnk-note:" + note.id;
    link.rel = "noopener noreferrer";
    link.textContent = note.title || "Без названия";
    range.deleteContents();
    range.insertNode(link);
    range.setStartAfter(link);
    range.collapse(true);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    editor.focus();
    pendingLinkRangeRef.current = null;
    setInternalLinkQuery(null);
    markDirty();
    setDraft((current) => current ? { ...current, content: editor.innerHTML } : current);
  }
  function markDirty() {
    dirtyRef.current = true;
    setSaveState(navigator.onLine ? "unsaved" : "offline");
  }
  function format(command: string) {
    editorRef.current?.focus();
    document.execCommand(command, false);
    if (editorRef.current) {
      markDirty();
      setDraft((current) => current ? { ...current, content: editorRef.current!.innerHTML } : current);
    }
  }
  async function addAttachments(files: FileList | null) {
    if (!files || !supabase || !draft || draft.is_encrypted) return;
    if (draft.id.startsWith("draft-")) { setError("Сначала сохрани заметку, затем добавляй вложения."); return; }
    const selectedFiles = Array.from(files);
    const allowedExtensions = new Set(["png", "jpg", "jpeg", "webp", "gif", "pdf", "txt", "docx", "xlsx", "zip"]);
    const unsupported = selectedFiles.find((file) => !allowedExtensions.has(file.name.split(".").pop()?.toLowerCase() || ""));
    if (unsupported) {
      setError("Поддерживаются PNG, JPG, JPEG, WEBP, GIF, PDF, TXT, DOCX, XLSX и ZIP.");
      return;
    }
    const maxFileSize = 50 * 1024 * 1024;
    if (selectedFiles.some((file) => file.size > maxFileSize)) {
      setError("Размер каждого файла не должен превышать 50 МБ.");
      return;
    }
    setBusy(true); setError("");
    const uploadedPaths: string[] = [];
    try {
      const userResult = await supabase.auth.getUser();
      if (userResult.error || !userResult.data.user) throw new Error("Сессия истекла. Войди снова.");
      const user = userResult.data.user;
      const added: NoteAttachment[] = [];
      for (const file of selectedFiles) {
        const path = user.id + "/" + draft.id + "/" + crypto.randomUUID() + "-" + file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const { error: uploadError } = await supabase.storage.from("note-attachments").upload(path, file, { contentType: file.type || "application/octet-stream" });
        if (uploadError) throw uploadError;
        uploadedPaths.push(path);
        added.push({ name: file.name, path, type: file.type, size: file.size, uploaded_at: new Date().toISOString() });
      }
      const currentNote = notes.find((note) => note.id === draft.id);
      if (!currentNote) throw new Error("Сначала сохрани заметку, затем добавляй вложения.");
      const currentAttachments = Array.isArray(currentNote.attachments) ? currentNote.attachments : [];
      const next = [...currentAttachments, ...added];
      const updateResult = await supabase.from("user_notes")
        .update({ attachments: next, updated_at: new Date().toISOString() })
        .eq("id", draft.id)
        .eq("updated_at", currentNote.updated_at)
        .select("*")
        .single();
      if (updateResult.error) throw updateResult.error;
      const updatedNote = updateResult.data as NoteRow;
      if (selectedIdRef.current === draft.id) setAttachments(next);
      setNotes((current) => current.map((note) => note.id === updatedNote.id ? updatedNote : note));
    } catch (e) {
      if (uploadedPaths.length) await supabase.storage.from("note-attachments").remove(uploadedPaths);
      setError(e instanceof Error ? e.message : "Не удалось прикрепить файл.");
    } finally { setBusy(false); }
  }
  async function removeAttachment(item: NoteAttachment) {
    if (!supabase || !selectedNote) return;
    const currentNote = notes.find((note) => note.id === selectedNote.id);
    if (!currentNote) return;
    const currentAttachments = Array.isArray(currentNote.attachments) ? currentNote.attachments : [];
    const deletedAt = new Date().toISOString();
    let found = false;
    const next = currentAttachments.map((entry) => {
      if (entry.path !== item.path || entry.deleted_at) return entry;
      found = true;
      return { ...entry, deleted_at: deletedAt };
    });
    if (!found) return;
    const updateResult = await supabase.from("user_notes")
      .update({ attachments: next, updated_at: deletedAt })
      .eq("id", currentNote.id)
      .eq("updated_at", currentNote.updated_at)
      .select("*")
      .single();
    if (updateResult.error) {
      setError(updateResult.error.code === "PGRST116" ? "Заметка изменилась в другом окне. Обнови страницу и повтори действие." : updateResult.error.message);
      return;
    }
    const updatedNote = updateResult.data as NoteRow;
    if (selectedIdRef.current === selectedNote.id) setAttachments(next);
    setNotes((current) => current.map((note) => note.id === updatedNote.id ? updatedNote : note));
  }
  async function downloadAttachment(item: NoteAttachment) {
    if (!supabase) return;
    const { data, error: signedUrlError } = await supabase.storage.from("note-attachments").createSignedUrl(item.path, 60, { download: item.name });
    if (signedUrlError || !data?.signedUrl) { setError(signedUrlError?.message || "Не удалось подготовить скачивание."); return; }
    const link = document.createElement("a");
    link.href = data.signedUrl;
    link.target = "_blank";
    link.rel = "noreferrer";
    document.body.appendChild(link);
    link.click();
    link.remove();
  }
  useEffect(() => {
    let cancelled = false;
    async function sign() {
      const activeAttachments = attachments.filter((item) => !item.deleted_at);
      if (!supabase || !activeAttachments.length) { setAttachmentUrls({}); return; }
      const entries = await Promise.all(activeAttachments.map(async (item) => {
        const { data } = await supabase.storage.from("note-attachments").createSignedUrl(item.path, 3600);
        return [item.path, data?.signedUrl || ""] as const;
      }));
      if (!cancelled) setAttachmentUrls(Object.fromEntries(entries));
    }
    void sign();
    return () => { cancelled = true; };
  }, [attachments, supabase]);

  if (loading) return <main className="notes-loading"><LoaderCircle size={18} /> Загружаем заметки…</main>;
  if (!authorized) return <main className="notes-loading"><p>{error || "Проверяем доступ…"}</p><Link href="/select">Назад</Link></main>;

  return (
    <main className="notes-page">
      <header className="notes-header">
        <div className="notes-header-left"><Link href="/select" className="notes-back"><ArrowLeft size={16} /> Разделы</Link><span className="notes-header-caption">Заметки</span></div>
        <div className="notes-header-actions"><input ref={importInput} hidden type="file" multiple accept=".md,.markdown,.txt,.html,.htm,.json" onChange={(event) => { void importNotes(event.currentTarget.files); }} /><button className="notes-import-button" onClick={() => importInput.current?.click()} disabled={busy} title="Импортировать заметки" aria-label="Импортировать заметки"><FileUp size={16} /><span>{busy ? "Импорт…" : "Импорт"}</span></button><Controls languageOnly/><button className="notes-theme-button" onClick={toggleTheme} title="Сменить тему" aria-label="Сменить тему">{theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}</button><button className="notes-new-button" aria-label="Новая заметка" onClick={createNote}><FilePlus2 size={16} /> Новая заметка</button></div>
      </header>
      <div className={"notes-layout " + (mobileNoteListOpen ? "is-mobile-list" : "is-mobile-editor")}>
        <aside className="notes-sidebar">
          <div className="notes-sidebar-heading"><span>Все заметки</span><span>{notes.length}</span></div>
          <label className="notes-search"><Search size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Поиск заметок" /></label>
          <nav className="notes-view-tabs" aria-label="Фильтр заметок">
            <button type="button" className={noteView === "all" ? "is-active" : ""} onClick={() => changeNoteView("all")}>Все <span>{notes.filter((note) => !note.deleted_at).length}</span></button>
            <button type="button" className={noteView === "favorites" ? "is-active" : ""} onClick={() => changeNoteView("favorites")}>Избранное</button>
            <button type="button" className={noteView === "trash" ? "is-active" : ""} onClick={() => changeNoteView("trash")}>Корзина <span>{notes.filter((note) => note.deleted_at).length}</span></button>
          </nav>
          {noteView === "trash" && notes.some((note) => note.deleted_at) && <button type="button" className="notes-empty-trash" disabled={clearingTrash} onClick={requestEmptyTrash}>
            {clearingTrash ? <LoaderCircle size={13} className="notes-trash-spinner" /> : <Trash2 size={13} />} {clearingTrash ? "Очищаем…" : "Очистить корзину"}
          </button>}
          <div className="notes-folders">
            <div className="notes-folders-heading"><span>Папки</span><button type="button" onClick={() => void createFolder()} aria-label="Создать папку" title="Создать папку"><Plus size={14} /></button></div>
            {folders.map((folder) => <div className={"notes-folder-row" + (selectedFolderId === folder.id ? " is-active" : "")} key={folder.id}>
              <button type="button" className="notes-folder-open" onClick={() => openFolder(folder.id)}><Folder size={14} /><span>{folder.name}</span></button>
              <button type="button" onClick={() => void renameFolder(folder)} aria-label={"Переименовать " + folder.name} title="Переименовать"><Pencil size={12} /></button>
              <button type="button" onClick={() => void deleteFolder(folder)} aria-label={"Удалить " + folder.name} title="Удалить"><Trash2 size={12} /></button>
            </div>)}
          </div>
          <div className="notes-list">
            {filteredNotes.map((note) => (
              <button key={note.id} className={"notes-list-item " + (selectedId === note.id ? "is-active" : "")} onClick={() => runAfterSave(() => openNote(note))}>
                <span className="notes-list-icon">{note.is_encrypted ? <LockKeyhole size={15} /> : <FileText size={15} />}</span>
                <span className="notes-list-copy"><strong>{note.is_encrypted ? "Зашифрованная заметка" : note.title || "Без названия"}</strong><small>{new Date(note.updated_at).toLocaleDateString(locale === "en" ? "en-US" : "ru-RU")}</small></span>
              </button>
            ))}
            {!filteredNotes.length && <p className="notes-empty-list">{search ? "Ничего не найдено" : "Здесь пока пусто"}</p>}
          </div>

        </aside>

        <section className="notes-editor">
          {draft ? (
            <>
              <div className="notes-editor-toolbar">
                <div className="notes-toolbar-leading"><button type="button" className="notes-mobile-list-button" onClick={() => setMobileNoteListOpen(true)}><ArrowLeft size={14} /> Список</button><span role="status" className={"notes-updated notes-save-status is-" + saveState}>{saveState === "saving" ? "Сохранение…" : saveState === "unsaved" ? "Изменения ожидают сохранения" : saveState === "offline" ? "Нет подключения" : saveState === "error" ? "Ошибка сохранения" : "Сохранено"}</span></div>
                <div className="notes-actions">
                  {draft.is_encrypted && draft.content && <button className="notes-icon-button" title="Отключить шифрование" onClick={() => void disableEncryption()}><LockOpen size={16} /></button>}
                  {!draft.is_encrypted && !selectedNote?.deleted_at && <button className="notes-icon-button" title={draft.id.startsWith("draft-") ? "Сначала сохраните заметку" : "Зашифровать заметку"} disabled={draft.id.startsWith("draft-")} onClick={() => setPasswordMode("encrypt")}><LockKeyhole size={16} /></button>}
                  {selectedNote && !selectedNote.deleted_at && <button className="notes-icon-button" title={selectedNote.is_favorite ? "Убрать из избранного" : "В избранное"} aria-label={selectedNote.is_favorite ? "Убрать из избранного" : "Добавить в избранное"} onClick={() => void toggleNoteFlag("is_favorite")}><Star size={16} fill={selectedNote.is_favorite ? "currentColor" : "none"} /></button>}
                  {selectedNote && !selectedNote.deleted_at && <button className="notes-icon-button" title={selectedNote.is_pinned ? "Открепить заметку" : "Закрепить заметку"} aria-label={selectedNote.is_pinned ? "Открепить заметку" : "Закрепить заметку"} onClick={() => void toggleNoteFlag("is_pinned")}><Pin size={16} fill={selectedNote.is_pinned ? "currentColor" : "none"} /></button>}
                  {selectedNote && !selectedNote.deleted_at && <button className="notes-icon-button" title="История версий" aria-label="Открыть историю версий" onClick={() => void openHistory()}><History size={16} /></button>}
                  {selectedNote?.deleted_at && <button className="notes-icon-button" title="Восстановить заметку" onClick={() => void restoreNote()}><RotateCcw size={16} /></button>}
                  {selectedNote && !selectedNote.deleted_at && <select className="notes-move-select" aria-label="Переместить в папку" value={selectedNote.folder_id || ""} onChange={(event) => void moveSelectedNote(event.target.value || null)}><option value="">Без папки</option>{folders.map((folder) => <option key={folder.id} value={folder.id}>{folder.name}</option>)}</select>}
                  <button className="notes-icon-button" title="Экспортировать" onClick={exportNote}><ArrowDownToLine size={16} /></button>
                  {selectedNote && <button className="notes-icon-button notes-delete" title={selectedNote.deleted_at ? "Удалить навсегда" : "Переместить в корзину"} onClick={requestRemoveNote}><Trash2 size={16} /></button>}
                  <button className="notes-save-button" onClick={() => void saveNote()} disabled={saving || (draft.is_encrypted && !draft.content)}><Check size={15} /> {saving ? "Сохраняем…" : "Сохранить"}</button>
                </div>
              </div>
              {draft.is_encrypted && !draft.content && <div className="notes-locked-state"><LockKeyhole size={23} /><strong>Заметка зашифрована</strong><span>Содержимое доступно только после ввода пароля.</span><button onClick={() => setPasswordMode("unlock")}>Открыть заметку</button></div>}
              {(!draft.is_encrypted || draft.content) && <div className="notes-writing-area"><input className="notes-title-input" aria-label={locale==="en"?"Note title":"Название заметки"} value={draft.title} onChange={(event) => { markDirty(); setDraft((current) => current ? { ...current, title: event.target.value } : current); }} placeholder="Название заметки" disabled={draft.is_encrypted && !draft.content} /><div className="notes-format-toolbar">
                <button type="button" title="Жирный" onClick={() => format("bold")}><Bold size={16} /></button>
                <button type="button" title="Курсив" onClick={() => format("italic")}><Italic size={16} /></button>
                <button type="button" title="Подчёркнутый" onClick={() => format("underline")}><UnderlineIcon size={16} /></button>
                <span />
                <button type="button" title="Маркированный список" onClick={() => format("insertUnorderedList")}><List size={16} /></button>
                <button type="button" title="Нумерованный список" onClick={() => format("insertOrderedList")}><ListOrdered size={16} /></button>
                <button type="button" title="Вставить ссылку на заметку (можно также набрать [[)" onMouseDown={(event) => event.preventDefault()} onClick={createInternalLink}><Link2 size={16} /></button>
                <span />
                <button type="button" title="Добавить изображение" disabled={draft.is_encrypted || busy || draft.id.startsWith("draft-")} onClick={() => imageInput.current?.click()}><ImagePlus size={16} /></button>
                <button type="button" title="Прикрепить файл" disabled={draft.is_encrypted || busy || draft.id.startsWith("draft-")} onClick={() => fileInput.current?.click()}><Paperclip size={16} /></button>
                <input ref={imageInput} hidden type="file" accept=".png,.jpg,.jpeg,.webp,.gif" multiple onChange={(e) => { void addAttachments(e.target.files); e.currentTarget.value = ""; }} />
                <input ref={fileInput} hidden type="file" accept=".png,.jpg,.jpeg,.webp,.gif,.pdf,.txt,.docx,.xlsx,.zip" multiple onChange={(e) => { void addAttachments(e.target.files); e.currentTarget.value = ""; }} />
              </div>
              <div ref={editorRef} className="notes-content-input" role="textbox" aria-multiline="true" aria-label={locale==="en"?"Note body":"Текст заметки"} dir="ltr" contentEditable={!draft.is_encrypted} suppressContentEditableWarning data-placeholder={locale==="en"?"Start writing…":"Начни записывать…"} onInput={(event) => {
                 const content = event.currentTarget.innerHTML;
                 markDirty();
                 setDraft((current) => current ? { ...current, content } : current);
                 const selection = window.getSelection();
                 const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
                 const editor = editorRef.current;
                 if (editor && range && editor.contains(range.startContainer) && range.startContainer.nodeType === Node.TEXT_NODE) {
                   const textBefore = range.startContainer.textContent?.slice(0, range.startOffset) || "";
                   const match = textBefore.match(/\[\[([^\[\]]*)$/);
                   if (match) {
                     const replacement = range.cloneRange();
                     replacement.setStart(range.startContainer, range.startOffset - match[0].length);
                     pendingLinkRangeRef.current = replacement;
                     setInternalLinkQuery(match[1]);
                   } else {
                     pendingLinkRangeRef.current = null;
                     setInternalLinkQuery(null);
                   }
                 } else {
                   pendingLinkRangeRef.current = null;
                   setInternalLinkQuery(null);
                 }
               }}
               onKeyDown={(event) => { if (event.key === "Escape" && internalLinkQuery !== null) { pendingLinkRangeRef.current = null; setInternalLinkQuery(null); } }}
               onClick={(event) => { const link = (event.target as HTMLElement).closest("a"); const href = link?.getAttribute("href") || ""; const match = href.match(/^#(?:lnk|luno)-note:([a-zA-Z0-9-]+)$/); if (match) { event.preventDefault(); const target = notes.find((note) => note.id === match[1]); if (target) runAfterSave(() => { if (target.deleted_at) setNoteView("trash"); openNote(target); }); else setError("Заметка по этой ссылке больше не существует."); } }} />
              {internalLinkQuery !== null && <div className="notes-link-picker" role="group" aria-label="Выбрать заметку">
                 <div className="notes-link-picker-heading"><span>Ссылка на заметку</span><button type="button" onClick={() => { pendingLinkRangeRef.current = null; setInternalLinkQuery(null); }} aria-label="Закрыть список"><X size={14} /></button></div>
                 {linkSuggestions.length ? linkSuggestions.map((note) => <button type="button" className="notes-link-option" key={note.id} onMouseDown={(event) => event.preventDefault()} onClick={() => insertInternalLink(note)}><span>{note.title || "Без названия"}</span><small>{new Date(note.updated_at).toLocaleDateString(locale === "en" ? "en-US" : "ru-RU")}</small></button>) : <p className="notes-link-empty">{notes.some((note) => !note.deleted_at && !note.is_encrypted) ? "Подходящих заметок нет" : "Сначала создай обычную заметку"}</p>}
               </div>}
               {visibleAttachments.length > 0 && <div className="notes-attachments">{visibleAttachments.map((item) => <div className="notes-attachment" key={item.path}>{item.type.startsWith("image/") && attachmentUrls[item.path] ? <a href={attachmentUrls[item.path]} target="_blank" rel="noreferrer"><img src={attachmentUrls[item.path]} alt={item.name} /></a> : <a href={attachmentUrls[item.path] || "#"} target="_blank" rel="noreferrer"><FileText size={17} /><span>{item.name}</span></a>}<button type="button" onClick={() => void downloadAttachment(item)} aria-label={"Скачать " + item.name} title="Скачать"><ArrowDownToLine size={14} /></button><button type="button" onClick={() => void removeAttachment(item)} aria-label="Удалить вложение" title="Удалить"><X size={14} /></button></div>)}</div>}</div>}
              {draft.is_encrypted && draft.content && <p className="notes-encrypted-hint"><LockKeyhole size={13} /> Заметка открыта. Сохрани изменения, чтобы обновить шифротекст.</p>}
            </>
          ) : (
            <div className="notes-placeholder"><FileText size={28} strokeWidth={1.3} /><h2>Твои заметки</h2><p>Записывай мысли, планы и всё, к чему захочешь вернуться.</p><button onClick={createNote}>Создать заметку</button></div>
          )}
          {error && <p className="notes-error" role="alert">{error}</p>}
        </section>
      </div>
      {historyOpen && <div className="notes-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setHistoryOpen(false); }}><section className="notes-history-modal" role="dialog" aria-modal="true" aria-labelledby="notes-history-title"><header><div><h2 id="notes-history-title">История изменений</h2><p>До 30 предыдущих версий заметки</p></div><button type="button" className="notes-modal-close" onClick={() => setHistoryOpen(false)} aria-label="Закрыть"><X size={17} /></button></header>{historyLoading ? <p className="notes-history-empty">Загружаем историю…</p> : versions.length ? <div className="notes-history-list">{versions.map((version) => <article className="notes-history-item" key={version.id}><div><strong>{version.is_encrypted ? "Зашифрованная версия" : version.title || "Без названия"}</strong><time>{new Date(version.created_at).toLocaleString(locale === "en" ? "en-US" : "ru-RU")}</time>{!version.is_encrypted && <p>{version.content.replace(/<[^>]*>/g, " ").slice(0, 180) || "Пустая заметка"}</p>}</div><button type="button" onClick={() => void restoreVersion(version)}>Восстановить</button></article>)}</div> : <p className="notes-history-empty">Предыдущих версий пока нет.</p>}</section></div>}
      {passwordMode && <div className="notes-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) { setPasswordMode(null); setPassword(""); } }}><section className="notes-password-modal" role="dialog" aria-modal="true" aria-labelledby="notes-password-title"><button className="notes-modal-close" onClick={() => { setPasswordMode(null); setPassword(""); }} aria-label="Закрыть"><X size={17} /></button><LockKeyhole size={22} /><h2 id="notes-password-title">{passwordMode === "encrypt" ? "Зашифровать заметку" : "Открыть заметку"}</h2><p>{passwordMode === "encrypt" ? "Придумай пароль. Без него восстановить содержимое будет невозможно." : "Введи пароль, который использовался при шифровании."}</p><input type="password" autoFocus minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Пароль (не менее 8 символов)" onKeyDown={(event) => { if (event.key === "Enter") void applyPassword(); }} /><button className="notes-password-submit" disabled={busy || password.length < 8} onClick={() => void applyPassword()}>{busy ? "Подожди…" : passwordMode === "encrypt" ? "Зашифровать" : "Открыть"}</button></section></div>}
    </main>
  );
}
