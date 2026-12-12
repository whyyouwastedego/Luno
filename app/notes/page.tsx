"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft, ArrowDownToLine, FilePlus2, FileText, LockKeyhole, LockOpen,
  Search, Trash2, X, Check, LoaderCircle, Sun, Moon, Bold, Italic, Underline as UnderlineIcon, List, ListOrdered, ImagePlus, Paperclip
} from "lucide-react";
import { getSupabaseBrowserClient } from "../../lib/supabase/client";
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
};

type NoteDraft = { id: string; title: string; content: string; is_encrypted: boolean };
type NoteAttachment = { name: string; path: string; type: string; size: number };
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

function downloadFile(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export default function NotesPage() {
  const [notes, setNotes] = useState<NoteRow[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<NoteDraft | null>(null);
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [password, setPassword] = useState("");
  const [unlockedPassword, setUnlockedPassword] = useState("");
  const [passwordMode, setPasswordMode] = useState<"encrypt" | "unlock" | null>(null);
  const [busy, setBusy] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [attachments, setAttachments] = useState<NoteAttachment[]>([]);
  const [attachmentUrls, setAttachmentUrls] = useState<Record<string, string>>({});
  const imageInput = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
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
    if (rows.length) setSelectedId((current) => current || rows[0].id);
    setAuthorized(true);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    const saved = window.localStorage.getItem("luno-theme");
    const initialTheme = saved === "dark" ? "dark" : "light";
    document.documentElement.dataset.theme = initialTheme;
    setTheme(initialTheme);
    void loadNotes();
  }, [loadNotes]);

  const selectedNote = useMemo(() => notes.find((note) => note.id === selectedId) || null, [notes, selectedId]);

  function openNote(note: NoteRow) {
    setUnlockedPassword("");
    setSelectedId(note.id);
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
    openNote(selectedNote);
    // Keep the editor in sync when the selected record changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  function createNote() {
    const id = "draft-" + crypto.randomUUID();
    setSelectedId(id);
    setDraft({ id, title: "", content: "", is_encrypted: false });\n    setAttachments([]);
    setError("");
  }

  async function saveNote() {
    if (!supabase || !draft) return;
    if (!draft.title.trim() && !draft.content.trim()) { setError("Добавь заголовок или текст заметки."); return; }
    setSaving(true); setError("");
    try {
      const isNew = draft.id.startsWith("draft-");
      let payload: Record<string, unknown> = {
        title: draft.title.trim() || "Без названия",
        content: draft.content,
        is_encrypted: false,
        encryption_salt: null,
        encryption_iv: null,
        updated_at: new Date().toISOString(),
        attachments,
      };
      if (draft.is_encrypted) {
        if (!unlockedPassword) throw new Error("Открой заметку паролем перед сохранением.");
        const encrypted = await encryptNote(draft.title, draft.content, unlockedPassword);
        payload = {
          title: "Зашифрованная заметка",
          content: encrypted.content,
          is_encrypted: true,
          encryption_salt: encrypted.encryption_salt,
          encryption_iv: encrypted.encryption_iv,
          updated_at: new Date().toISOString(),
        };
      }
      const result = isNew
        ? await supabase.from("user_notes").insert(payload).select("*").single()
        : await supabase.from("user_notes").update(payload).eq("id", draft.id).select("*").single();
      if (result.error) throw result.error;
      const row = result.data as NoteRow;
      setAttachments(Array.isArray((row as any).attachments) ? (row as any).attachments : []);
      setNotes((current) => [row, ...current.filter((item) => item.id !== row.id)]);
      setSelectedId(row.id);
      setDraft({
        id: row.id,
        title: row.is_encrypted ? draft.title : row.title,
        content: row.is_encrypted ? draft.content : row.content,
        is_encrypted: row.is_encrypted,
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Не удалось сохранить заметку.");
    } finally {
      setSaving(false);
    }
  }

  async function removeNote() {
    if (!supabase || !selectedNote || !window.confirm("Удалить эту заметку?")) return;
    const { error: deleteError } = await supabase.from("user_notes").delete().eq("id", selectedNote.id);
    if (deleteError) { setError(deleteError.message); return; }
    const remaining = notes.filter((note) => note.id !== selectedNote.id);
    setNotes(remaining); setSelectedId(remaining[0]?.id || null); setDraft(null);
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

  function exportNote() {
    if (!selectedNote || !draft) return;
    const safeName = (draft.title || "luno-note").replace(/[\\/:*?"<>|]+/g, "-").slice(0, 60);
    if (selectedNote.is_encrypted && !draft.content) {
      downloadFile(safeName + ".luno.json", JSON.stringify({
        format: "luno-encrypted-note", version: 1, title: selectedNote.title, content: selectedNote.content,
        encryption_salt: selectedNote.encryption_salt, encryption_iv: selectedNote.encryption_iv,
      }, null, 2), "application/json");
      return;
    }
    downloadFile(safeName + ".md", "# " + draft.title + "\n\n" + draft.content, "text/markdown;charset=utf-8");
  }

  const filteredNotes = notes.filter((note) => (note.is_encrypted ? "зашифрованная заметка" : note.title + " " + note.content.replace(/<[^>]*>/g, " ")).toLowerCase().includes(search.toLowerCase()));

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem("luno-theme", next);
  }
  function format(command: string) {
    editorRef.current?.focus();
    document.execCommand(command, false);
    if (editorRef.current) setDraft((current) => current ? { ...current, content: editorRef.current!.innerHTML } : current);
  }
  async function addAttachments(files: FileList | null) {
    if (!files || !supabase || !draft || draft.is_encrypted) return;
    if (draft.id.startsWith("draft-")) { setError("Сначала сохрани заметку, затем добавляй вложения."); return; }
    setBusy(true); setError("");
    try {
      const user = (await supabase.auth.getUser()).data.user;
      if (!user) throw new Error("Сессия истекла. Войди снова.");
      const added: NoteAttachment[] = [];
      for (const file of Array.from(files)) {
        const path = user.id + "/" + draft.id + "/" + crypto.randomUUID() + "-" + file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const { error: uploadError } = await supabase.storage.from("note-attachments").upload(path, file, { contentType: file.type || "application/octet-stream" });
        if (uploadError) throw uploadError;
        added.push({ name: file.name, path, type: file.type, size: file.size });
      }
      const next = [...attachments, ...added];
      const { error: updateError } = await supabase.from("user_notes").update({ attachments: next }).eq("id", draft.id);
      if (updateError) throw updateError;
      setAttachments(next);
    } catch (e) { setError(e instanceof Error ? e.message : "Не удалось прикрепить файл."); }
    finally { setBusy(false); }
  }
  async function removeAttachment(item: NoteAttachment) {
    if (!supabase || !selectedNote) return;
    const next = attachments.filter((entry) => entry.path !== item.path);
    const { error: storageError } = await supabase.storage.from("note-attachments").remove([item.path]);
    if (storageError) { setError(storageError.message); return; }
    const { error: updateError } = await supabase.from("user_notes").update({ attachments: next }).eq("id", selectedNote.id);
    if (updateError) { setError(updateError.message); return; }
    setAttachments(next);
  }
  useEffect(() => {
    let cancelled = false;
    async function sign() {
      if (!supabase || !attachments.length) { setAttachmentUrls({}); return; }
      const entries = await Promise.all(attachments.map(async (item) => {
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
        <div className="notes-header-actions"><button className="notes-theme-button" onClick={toggleTheme} title="Сменить тему" aria-label="Сменить тему">{theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}</button><button className="notes-new-button" onClick={createNote}><FilePlus2 size={16} /> Новая заметка</button></div>
      </header>
      <div className="notes-layout">
        <aside className="notes-sidebar">
          <div className="notes-sidebar-heading"><span>Все заметки</span><span>{notes.length}</span></div>
          <label className="notes-search"><Search size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Поиск заметок" /></label>
          <div className="notes-list">
            {filteredNotes.map((note) => (
              <button key={note.id} className={"notes-list-item " + (selectedId === note.id ? "is-active" : "")} onClick={() => openNote(note)}>
                <span className="notes-list-icon">{note.is_encrypted ? <LockKeyhole size={15} /> : <FileText size={15} />}</span>
                <span className="notes-list-copy"><strong>{note.is_encrypted ? "Зашифрованная заметка" : note.title || "Без названия"}</strong><small>{new Date(note.updated_at).toLocaleDateString("ru-RU")}</small></span>
              </button>
            ))}
            {!filteredNotes.length && <p className="notes-empty-list">{search ? "Ничего не найдено" : "Здесь пока пусто"}</p>}
          </div>

        </aside>

        <section className="notes-editor">
          {draft ? (
            <>
              <div className="notes-editor-toolbar">
                <span className="notes-updated"></span>
                <div className="notes-actions">
                  {draft.is_encrypted && draft.content && <button className="notes-icon-button" title="Отключить шифрование" onClick={() => void disableEncryption()}><LockOpen size={16} /></button>}
                  {!draft.is_encrypted && <button className="notes-icon-button" title={draft.id.startsWith("draft-") ? "Сначала сохраните заметку" : "Зашифровать заметку"} disabled={draft.id.startsWith("draft-")} onClick={() => setPasswordMode("encrypt")}><LockKeyhole size={16} /></button>}
                  <button className="notes-icon-button" title="Экспортировать" onClick={exportNote}><ArrowDownToLine size={16} /></button>
                  {selectedNote && <button className="notes-icon-button notes-delete" title="Удалить заметку" onClick={() => void removeNote()}><Trash2 size={16} /></button>}
                  <button className="notes-save-button" onClick={() => void saveNote()} disabled={saving || (draft.is_encrypted && !draft.content)}><Check size={15} /> {saving ? "Сохраняем…" : "Сохранить"}</button>
                </div>
              </div>
              {draft.is_encrypted && !draft.content && <div className="notes-locked-state"><LockKeyhole size={23} /><strong>Заметка зашифрована</strong><span>Содержимое доступно только после ввода пароля.</span><button onClick={() => setPasswordMode("unlock")}>Открыть заметку</button></div>}
              {(!draft.is_encrypted || draft.content) && <div className="notes-writing-area"><input className="notes-title-input" value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} placeholder="Название заметки" disabled={draft.is_encrypted && !draft.content} /><div className="notes-format-toolbar">
                <button type="button" title="Жирный" onClick={() => format("bold")}><Bold size={16} /></button>
                <button type="button" title="Курсив" onClick={() => format("italic")}><Italic size={16} /></button>
                <button type="button" title="Подчёркнутый" onClick={() => format("underline")}><UnderlineIcon size={16} /></button>
                <span />
                <button type="button" title="Маркированный список" onClick={() => format("insertUnorderedList")}><List size={16} /></button>
                <button type="button" title="Нумерованный список" onClick={() => format("insertOrderedList")}><ListOrdered size={16} /></button>
                <span />
                <button type="button" title="Добавить изображение" disabled={draft.is_encrypted || busy} onClick={() => imageInput.current?.click()}><ImagePlus size={16} /></button>
                <button type="button" title="Прикрепить файл" disabled={draft.is_encrypted || busy} onClick={() => fileInput.current?.click()}><Paperclip size={16} /></button>
                <input ref={imageInput} hidden type="file" accept="image/*" multiple onChange={(e) => void addAttachments(e.target.files)} />
                <input ref={fileInput} hidden type="file" multiple onChange={(e) => void addAttachments(e.target.files)} />
              </div>
              <div ref={editorRef} className="notes-content-input" contentEditable={!draft.is_encrypted} suppressContentEditableWarning dangerouslySetInnerHTML={{ __html: draft.content }} data-placeholder="Начни записывать…" onInput={(event) => setDraft({ ...draft, content: event.currentTarget.innerHTML })} />
              {attachments.length > 0 && <div className="notes-attachments">{attachments.map((item) => <div className="notes-attachment" key={item.path}>{item.type.startsWith("image/") && attachmentUrls[item.path] ? <a href={attachmentUrls[item.path]} target="_blank" rel="noreferrer"><img src={attachmentUrls[item.path]} alt={item.name} /></a> : <a href={attachmentUrls[item.path] || "#"} target="_blank" rel="noreferrer"><FileText size={17} /><span>{item.name}</span></a>}<button type="button" onClick={() => void removeAttachment(item)} aria-label="Удалить вложение"><X size={14} /></button></div>)}</div>}</div>}
              {draft.is_encrypted && draft.content && <p className="notes-encrypted-hint"><LockKeyhole size={13} /> Заметка открыта. Сохрани изменения, чтобы обновить шифротекст.</p>}
            </>
          ) : (
            <div className="notes-placeholder"><FileText size={28} strokeWidth={1.3} /><h2>Твои заметки</h2><p>Записывай мысли, планы и всё, к чему захочешь вернуться.</p><button onClick={createNote}>Создать заметку</button></div>
          )}
          {error && <p className="notes-error" role="alert">{error}</p>}
        </section>
      </div>
      {passwordMode && <div className="notes-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) { setPasswordMode(null); setPassword(""); } }}><section className="notes-password-modal" role="dialog" aria-modal="true" aria-labelledby="notes-password-title"><button className="notes-modal-close" onClick={() => { setPasswordMode(null); setPassword(""); }} aria-label="Закрыть"><X size={17} /></button><LockKeyhole size={22} /><h2 id="notes-password-title">{passwordMode === "encrypt" ? "Зашифровать заметку" : "Открыть заметку"}</h2><p>{passwordMode === "encrypt" ? "Придумай пароль. Без него восстановить содержимое будет невозможно." : "Введи пароль, который использовался при шифровании."}</p><input type="password" autoFocus minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Пароль (не менее 8 символов)" onKeyDown={(event) => { if (event.key === "Enter") void applyPassword(); }} /><button className="notes-password-submit" disabled={busy || password.length < 8} onClick={() => void applyPassword()}>{busy ? "Подожди…" : passwordMode === "encrypt" ? "Зашифровать" : "Открыть"}</button></section></div>}
    </main>
  );
}
