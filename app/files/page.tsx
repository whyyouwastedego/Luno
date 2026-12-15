"use client";

import { useCallback, useEffect, useMemo, useState, useRef } from "react";
import Link from "next/link";
import {
  ArrowDownToLine,
  ArrowLeft,
  FileArchive,
  FileImage,
  FileText,
  LoaderCircle,
  RotateCcw,
  Search,
  Trash2,
  LayoutGrid,
  List,
  Eye,
  X,
} from "lucide-react";
import { getSupabaseBrowserClient } from "../../lib/supabase/client";
import { Controls } from "../../components/Frame";
import { useLanguage } from "../../components/LanguageProvider";
import "./files.css";

type NoteAttachment = {
  name: string;
  path: string;
  type: string;
  size: number;
  uploaded_at?: string;
  deleted_at?: string | null;
};
type NoteRow = {
  id: string;
  title: string;
  is_encrypted: boolean;
  attachments?: NoteAttachment[] | null;
  updated_at: string;
  deleted_at?: string | null;
};
type FileItem = { attachment: NoteAttachment; note: NoteRow };
type FileFilter = "all" | "images" | "documents" | "archives";

function categoryOf(item: NoteAttachment): Exclude<FileFilter, "all"> {
  const extension = item.name.split(".").pop()?.toLowerCase() || "";
  if (
    item.type.startsWith("image/") ||
    ["png", "jpg", "jpeg", "webp", "gif"].includes(extension)
  )
    return "images";
  if (extension === "zip" || item.type.includes("zip")) return "archives";
  return "documents";
}
function formatSize(bytes: number, locale: "ru" | "en") {
  if (!Number.isFinite(bytes) || bytes < 0)
    return locale === "en" ? "Unknown size" : "Размер неизвестен";
  if (bytes < 1024) return bytes + (locale === "en" ? " B" : " Б");
  if (bytes < 1024 * 1024)
    return (bytes / 1024).toFixed(0) + (locale === "en" ? " KB" : " КБ");
  return (bytes / (1024 * 1024)).toFixed(1) + (locale === "en" ? " MB" : " МБ");
}
function typeLabel(item: NoteAttachment) {
  const extension = item.name.split(".").pop()?.toUpperCase();
  return extension && extension !== item.name.toUpperCase()
    ? extension
    : item.type || "Файл";
}

export default function FilesPage() {
  const { locale } = useLanguage();
  const [grid, setGrid] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const [preview, setPreview] = useState<{ name: string; url: string } | null>(
    null,
  );
  async function showImage(item: FileItem) {
    const storage = getSupabaseBrowserClient()?.storage;
    if (!storage) return;
    const { data, error } = await storage
      .from("note-attachments")
      .createSignedUrl(item.attachment.path, 60);
    if (error || !data) {
      setError(error?.message || "Не удалось открыть файл");
      return;
    }
    setPreview({ name: item.attachment.name, url: data.signedUrl });
    dialog.current?.showModal();
  }
  const [items, setItems] = useState<FileItem[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FileFilter>("all");
  const [sort, setSort] = useState<"newest" | "oldest">("newest");
  const [trashView, setTrashView] = useState(false);
  const [clearingTrash, setClearingTrash] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [error, setError] = useState("");
  const [busyKey, setBusyKey] = useState("");

  const loadFiles = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase ещё не настроен. Проверь переменные окружения сайта.");
      setLoading(false);
      return;
    }
    const { data: sessionData, error: sessionError } =
      await supabase.auth.getSession();
    if (sessionError || !sessionData.session) {
      window.location.replace("/login?next=/files");
      return;
    }
    const { data, error: queryError } = await supabase
      .from("user_notes")
      .select("id, title, is_encrypted, attachments, updated_at, deleted_at")
      .order("updated_at", { ascending: false });
    if (queryError) {
      setError(
        queryError.message.includes("attachments")
          ? "Файловый раздел ещё не настроен в базе данных. Примени миграцию supabase/migrations/20261212080000_note_attachments.sql в Supabase и обнови страницу."
          : queryError.message,
      );
      setLoading(false);
      return;
    }
    const rows = (data || []) as NoteRow[];
    const ownerPrefix = sessionData.session.user.id + "/";
    const nextItems = rows.flatMap((note) =>
      (Array.isArray(note.attachments) ? note.attachments : [])
        .filter(
          (attachment) =>
            typeof attachment.path === "string" &&
            attachment.path.startsWith(ownerPrefix),
        )
        .map((attachment) => ({ attachment, note })),
    );
    setItems(nextItems);
    setAuthorized(true);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadFiles();
  }, [loadFiles]);

  const activeCount = items.filter(
    ({ attachment }) => !attachment.deleted_at,
  ).length;
  const trashedCount = items.length - activeCount;
  const collectionCount = trashView ? trashedCount : activeCount;
  const hasExtraFilters = Boolean(search.trim()) || filter !== "all";
  const visibleItems = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("ru");
    return items
      .filter(({ attachment, note }) => {
        if (Boolean(attachment.deleted_at) !== trashView) return false;
        if (filter !== "all" && categoryOf(attachment) !== filter) return false;
        const noteTitle = note.is_encrypted
          ? "зашифрованная заметка"
          : note.title || "без названия";
        return (
          !query ||
          attachment.name.toLocaleLowerCase("ru").includes(query) ||
          noteTitle.toLocaleLowerCase("ru").includes(query)
        );
      })
      .sort((left, right) => {
        const leftDate = new Date(
          left.attachment.uploaded_at || left.note.updated_at,
        ).getTime();
        const rightDate = new Date(
          right.attachment.uploaded_at || right.note.updated_at,
        ).getTime();
        return sort === "newest" ? rightDate - leftDate : leftDate - rightDate;
      });
  }, [items, search, filter, sort, trashView]);

  async function downloadFile(item: FileItem) {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setError("");
    const { data, error: urlError } = await supabase.storage
      .from("note-attachments")
      .createSignedUrl(item.attachment.path, 60, {
        download: item.attachment.name,
      });
    if (urlError || !data?.signedUrl) {
      setError(urlError?.message || "Не удалось подготовить скачивание.");
      return;
    }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  async function updateFile(
    item: FileItem,
    action: "trash" | "restore" | "delete",
  ) {
    const { attachment, note } = item;
    if (
      action === "trash" &&
      !window.confirm(
        "Переместить «" +
          attachment.name +
          "» из заметки «" +
          (note.is_encrypted
            ? "Зашифрованная заметка"
            : note.title || "Без названия") +
          "» в корзину? Файл можно будет восстановить.",
      )
    )
      return;
    if (
      action === "delete" &&
      !window.confirm(
        "Удалить «" +
          attachment.name +
          "» из корзины навсегда? Если файл используется в других заметках, там он останется.",
      )
    )
      return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const key = note.id + ":" + attachment.path;
    setBusyKey(key);
    setError("");
    try {
      const { data: current, error: readError } = await supabase
        .from("user_notes")
        .select("attachments, updated_at")
        .eq("id", note.id)
        .maybeSingle();
      if (readError) throw readError;
      if (!current) throw new Error("Заметка больше недоступна.");
      const currentAttachments = (
        Array.isArray(current.attachments) ? current.attachments : []
      ) as NoteAttachment[];
      const matching = currentAttachments.filter(
        (entry) => entry.path === attachment.path,
      );
      if (
        !matching.length ||
        (action === "delete" && !matching.some((entry) => entry.deleted_at))
      ) {
        setItems((all) =>
          all.filter(
            (entry) =>
              !(
                entry.note.id === note.id &&
                entry.attachment.path === attachment.path
              ),
          ),
        );
        return;
      }
      const updatedAt = new Date().toISOString();
      const next =
        action === "delete"
          ? currentAttachments.filter((entry) => entry.path !== attachment.path)
          : currentAttachments.map((entry) =>
              entry.path === attachment.path
                ? {
                    ...entry,
                    deleted_at: action === "trash" ? updatedAt : null,
                  }
                : entry,
            );
      const { data: updated, error: updateError } = await supabase
        .from("user_notes")
        .update({ attachments: next, updated_at: updatedAt })
        .eq("id", note.id)
        .eq("updated_at", current.updated_at)
        .select("attachments, updated_at")
        .maybeSingle();
      if (updateError) throw updateError;
      if (!updated)
        throw new Error(
          "Заметка изменилась в другом окне. Обнови страницу и повтори действие.",
        );

      if (action !== "delete") {
        const updatedAttachment = (
          (updated.attachments || []) as NoteAttachment[]
        ).find((entry) => entry.path === attachment.path);
        if (!updatedAttachment)
          throw new Error("Не удалось обновить вложение. Обнови Центр файлов.");
        setItems((all) =>
          all.map((entry) =>
            entry.note.id === note.id &&
            entry.attachment.path === attachment.path
              ? {
                  ...entry,
                  attachment: updatedAttachment,
                  note: { ...entry.note, updated_at: updated.updated_at },
                }
              : entry,
          ),
        );
        return;
      }

      setItems((all) =>
        all.filter(
          (entry) =>
            !(
              entry.note.id === note.id &&
              entry.attachment.path === attachment.path
            ),
        ),
      );
      const { data: references, error: referenceError } = await supabase
        .from("user_notes")
        .select("id")
        .contains("attachments", [{ path: attachment.path }])
        .limit(1);
      if (referenceError) {
        setError(
          "Ссылка удалена из корзины, но файл оставлен в хранилище: не удалось проверить другие ссылки.",
        );
        return;
      }
      if ((references || []).length) {
        setError(
          "Ссылка удалена из корзины. Файл оставлен, потому что он используется в другой заметке.",
        );
        return;
      }
      const { error: storageError } = await supabase.storage
        .from("note-attachments")
        .remove([attachment.path]);
      if (storageError)
        setError(
          "Ссылка удалена из корзины, но файл не удалось очистить из хранилища: " +
            storageError.message,
        );
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Не удалось обновить файл.",
      );
    } finally {
      setBusyKey("");
    }
  }

  async function emptyFileTrash() {
    const trashed = items.filter(({ attachment }) =>
      Boolean(attachment.deleted_at),
    );
    if (!trashed.length) return;
    if (
      !window.confirm(
        "Удалить навсегда все " +
          trashed.length +
          " вложений из корзины? Используемые в других заметках файлы останутся.",
      )
    )
      return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    setClearingTrash(true);
    setError("");
    const pathsToClean = new Set<string>();
    let updateFailed = false;
    try {
      const byNote = new Map<string, Set<string>>();
      for (const { note, attachment } of trashed) {
        const paths = byNote.get(note.id) || new Set<string>();
        paths.add(attachment.path);
        byNote.set(note.id, paths);
      }

      for (const [noteId, paths] of byNote) {
        const { data: current, error: readError } = await supabase
          .from("user_notes")
          .select("attachments, updated_at")
          .eq("id", noteId)
          .maybeSingle();
        if (readError || !current) {
          updateFailed = true;
          continue;
        }

        const currentAttachments = (
          Array.isArray(current.attachments) ? current.attachments : []
        ) as NoteAttachment[];
        const removedPaths = currentAttachments
          .filter((entry) => paths.has(entry.path) && Boolean(entry.deleted_at))
          .map((entry) => entry.path);
        if (!removedPaths.length) continue;
        const removedSet = new Set(removedPaths);
        const next = currentAttachments.filter(
          (entry) => !(removedSet.has(entry.path) && Boolean(entry.deleted_at)),
        );
        const { data: updated, error: updateError } = await supabase
          .from("user_notes")
          .update({ attachments: next, updated_at: new Date().toISOString() })
          .eq("id", noteId)
          .eq("updated_at", current.updated_at)
          .select("id")
          .maybeSingle();
        if (updateError || !updated) {
          updateFailed = true;
          continue;
        }
        removedPaths.forEach((path) => pathsToClean.add(path));
      }

      await loadFiles();
      let cleanupFailed = false;
      for (const path of pathsToClean) {
        const { data: references, error: referenceError } = await supabase
          .from("user_notes")
          .select("id")
          .contains("attachments", [{ path }])
          .limit(1);
        if (referenceError) {
          cleanupFailed = true;
          continue;
        }
        if ((references || []).length) continue;
        const { error: storageError } = await supabase.storage
          .from("note-attachments")
          .remove([path]);
        if (storageError) cleanupFailed = true;
      }
      if (updateFailed || cleanupFailed)
        setError(
          "Корзина очищена не полностью: часть вложений или файлов не удалось удалить. Обнови страницу и повтори.",
        );
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Не удалось очистить корзину файлов.",
      );
    } finally {
      setClearingTrash(false);
    }
  }

  if (loading)
    return (
      <main className="files-loading">
        <LoaderCircle size={18} /> Загружаем файлы…
      </main>
    );
  if (!authorized)
    return (
      <main className="files-loading">
        <p role="alert">{error || "Проверяем доступ…"}</p>
        <Link className="files-back" href="/select">
          <ArrowLeft size={16} /> Разделы
        </Link>
      </main>
    );

  return (
    <main className="files-page">
      <header className="files-header">
        <Link className="files-back" href="/select">
          <ArrowLeft size={16} /> Разделы
        </Link>
        <span className="files-header-caption">Файлы</span>
        <Controls />
      </header>
      <section className="files-content">
        <div className="files-title-row">
          <div>
            <p className="files-eyebrow">ЛИЧНАЯ БИБЛИОТЕКА</p>
            <h1>Центр файлов</h1>
            <p className="files-description">
              Все вложения из заметок — в одном месте, с быстрым переходом к
              исходной записи.
            </p>
          </div>
          <span className="files-count">
            {items.length} {items.length === 1 ? "файл" : "файлов"}
          </span>
        </div>

        <div className="files-toolbar">
          <label className="files-search">
            <Search size={16} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label={locale === "en" ? "Search files" : "Поиск файлов"}
              placeholder="Найти файл или заметку"
            />
          </label>
          <div className="files-filters" aria-label="Фильтр файлов">
            <button
              type="button"
              className={filter === "all" ? "is-active" : ""}
              onClick={() => setFilter("all")}
            >
              Все
            </button>
            <button
              type="button"
              className={filter === "images" ? "is-active" : ""}
              onClick={() => setFilter("images")}
            >
              Изображения
            </button>
            <button
              type="button"
              className={filter === "documents" ? "is-active" : ""}
              onClick={() => setFilter("documents")}
            >
              Документы
            </button>
            <button
              type="button"
              className={filter === "archives" ? "is-active" : ""}
              onClick={() => setFilter("archives")}
            >
              Архивы
            </button>
          </div>
          <label className="files-sort">
            <span>Дата</span>
            <select
              value={sort}
              onChange={(event) =>
                setSort(event.target.value as "newest" | "oldest")
              }
            >
              <option value="newest">Сначала новые</option>
              <option value="oldest">Сначала старые</option>
            </select>
          </label>
        </div>

        <div
          className="files-trash-tabs"
          role="group"
          aria-label="Файлы и корзина"
        >
          <button
            type="button"
            aria-pressed={!trashView}
            className={!trashView ? "is-active" : ""}
            onClick={() => setTrashView(false)}
          >
            Файлы <span>{activeCount}</span>
          </button>
          <button
            type="button"
            aria-pressed={trashView}
            className={trashView ? "is-active" : ""}
            onClick={() => setTrashView(true)}
          >
            Корзина <span>{trashedCount}</span>
          </button>
          <button
            role="switch"
            aria-checked={grid}
            className="files-mode"
            aria-label={locale === "en" ? "Grid view" : "Вид сеткой"}
            onClick={() => setGrid(!grid)}
          >
            {grid ? <List size={18} /> : <LayoutGrid size={18} />}
          </button>
        </div>
        {trashView && trashedCount > 0 && (
          <button
            type="button"
            className="files-empty-trash"
            disabled={clearingTrash}
            onClick={() => void emptyFileTrash()}
          >
            {clearingTrash ? (
              <LoaderCircle size={14} className="files-spinner" />
            ) : (
              <Trash2 size={14} />
            )}{" "}
            {clearingTrash ? "Очищаем…" : "Очистить корзину"}
          </button>
        )}
        {error && (
          <p className="files-error" role="alert">
            {error}
          </p>
        )}
        {visibleItems.length ? (
          <div className={grid ? "files-list grid" : "files-list"}>
            {visibleItems.map((item) => {
              const { attachment, note } = item;
              const key = note.id + ":" + attachment.path;
              const category = categoryOf(attachment);
              const Icon =
                category === "images"
                  ? FileImage
                  : category === "archives"
                    ? FileArchive
                    : FileText;
              const date = attachment.uploaded_at || note.updated_at;
              return (
                <article className="files-row" key={key}>
                  <span className={"files-type-icon is-" + category}>
                    <Icon size={20} strokeWidth={1.6} />
                  </span>
                  <div className="files-file-copy">
                    <strong title={attachment.name}>{attachment.name}</strong>
                    <span>
                      {typeLabel(attachment)} <i />{" "}
                      {formatSize(attachment.size, locale)}
                    </span>
                  </div>
                  <div className="files-reference">
                    <Link href={"/notes?note=" + encodeURIComponent(note.id)}>
                      {note.is_encrypted
                        ? "Зашифрованная заметка"
                        : note.title || "Без названия"}{" "}
                      <span aria-hidden="true">↗</span>
                    </Link>
                    {(attachment.deleted_at || note.deleted_at) && (
                      <small>
                        {attachment.deleted_at
                          ? "В корзине"
                          : "Заметка в корзине"}
                      </small>
                    )}
                  </div>
                  <time className="files-date" dateTime={date}>
                    {new Date(date).toLocaleDateString(
                      locale === "en" ? "en-US" : "ru-RU",
                    )}
                  </time>
                  <div className="files-row-actions">
                    {category === "images" && (
                      <button
                        aria-label={
                          locale === "en" ? "Preview" : "Предпросмотр"
                        }
                        onClick={() => void showImage(item)}
                      >
                        <Eye size={16} />
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label={"Скачать " + attachment.name}
                      title="Скачать"
                      onClick={() => void downloadFile(item)}
                    >
                      <ArrowDownToLine size={16} />
                    </button>
                    {trashView ? (
                      <>
                        <button
                          type="button"
                          aria-label={"Восстановить " + attachment.name}
                          title="Восстановить из корзины"
                          disabled={busyKey === key || clearingTrash}
                          onClick={() => void updateFile(item, "restore")}
                        >
                          {busyKey === key ? (
                            <LoaderCircle size={16} className="files-spinner" />
                          ) : (
                            <RotateCcw size={16} />
                          )}
                        </button>
                        <button
                          type="button"
                          aria-label={"Удалить навсегда " + attachment.name}
                          title="Удалить навсегда"
                          disabled={busyKey === key || clearingTrash}
                          onClick={() => void updateFile(item, "delete")}
                        >
                          <Trash2 size={16} />
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        aria-label={"В корзину " + attachment.name}
                        title="В корзину"
                        disabled={busyKey === key || clearingTrash}
                        onClick={() => void updateFile(item, "trash")}
                      >
                        {busyKey === key ? (
                          <LoaderCircle size={16} className="files-spinner" />
                        ) : (
                          <Trash2 size={16} />
                        )}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="files-empty">
            <FileText size={25} strokeWidth={1.4} />
            <h2>
              {hasExtraFilters
                ? "Файлы не найдены"
                : trashView
                  ? "Корзина пуста"
                  : collectionCount
                    ? "Файлы не найдены"
                    : "Пока нет вложений"}
            </h2>
            <p>
              {hasExtraFilters
                ? "Измени запрос или фильтр."
                : trashView
                  ? "Удалённые вложения появятся здесь."
                  : collectionCount
                    ? "В этой категории пока нет файлов."
                    : "Прикрепляй документы и изображения к заметкам — они появятся здесь."}
            </p>
            {!trashView && !items.length && (
              <Link href="/notes">Открыть заметки</Link>
            )}
          </div>
        )}
      </section>
      <dialog
        className="preview"
        aria-label={preview?.name}
        ref={dialog}
        onClose={() => setPreview(null)}
      >
        <form method="dialog">
          <strong>{preview?.name}</strong>
          <button aria-label="Закрыть">
            <X />
          </button>
        </form>
        {preview && <img alt={preview.name} src={preview.url} />}
      </dialog>
      <footer className="files-footer">
        <Link href="/notes">Заметки</Link>
        <span /> <Link href="/">lnk67</Link>
      </footer>
    </main>
  );
}
