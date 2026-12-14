"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";

type Locale = "ru" | "en";
const LanguageContext = createContext<{ locale: Locale; toggle: () => void }>({ locale: "ru", toggle: () => {} });

const translations: Record<string, string> = {
  "пространство для идей": "a space for ideas",
  "Возможности": "Features", "О lnk67": "About lnk67", "Обратная связь": "Contact",
  "Войти": "Log in", "Начать бесплатно": "Get started",
  "Думай шире": "Think bigger", "Создавай": "Create", "вместе": "together",
  "Идеи становятся яснее, когда их можно увидеть.": "Ideas become clearer when you can see them.",
  "Собирай мысли, связывай их и превращай в планы —": "Bring thoughts together, connect them and turn them into plans —",
  "на одном бесконечном холсте.": "on one infinite canvas.",
  "Создать пространство": "Create a space", "Уже есть аккаунт? Войти": "Already have an account? Log in",
  "Бесплатно · Начни за минуту": "Free · Get started in a minute",
  "Нам доверяют команды из разных сфер": "Trusted by teams across industries",
  "Всё начинается": "It all starts", "с одной идеи.": "with one idea.",
  "Пространство, в котором мысли обретают форму, связи становятся видимыми, а совместная работа — понятнее.": "A space where thoughts take shape, connections become visible and collaboration feels clearer.",
  "ОДНО ПРОСТРАНСТВО — МНОГО ВОЗМОЖНОСТЕЙ": "ONE SPACE — MANY POSSIBILITIES",
  "Работай с идеями": "Work with ideas", "по-своему.": "your way.",
  "Не нужно переключаться между десятками инструментов, чтобы увидеть целое. Собирай свой процесс в lnk67.": "No need to switch between dozens of tools to see the whole picture. Build your workflow in lnk67.",
  "Бесконечный холст": "Infinite canvas", "Пространство без рамок": "Room to think",
  "Свободное пространство, где можно разложить идеи, заметки и материалы так, как удобно именно тебе.": "An open space to arrange ideas, notes and materials in the way that works for you.",
  "Связи между идеями": "Connections between ideas", "От мысли к системе": "From thought to system",
  "Соединяй элементы, выстраивай логику и замечай взаимосвязи, которые раньше терялись в потоке мыслей.": "Connect elements, build a clear logic and spot relationships that used to get lost in the flow of thoughts.",
  "Работа вместе": "Work together", "Командный процесс": "Teamwork",
  "Обсуждай идеи и собирай общую картину с командой — в одном общем пространстве.": "Discuss ideas and build a shared picture with your team in one shared space.",
  "Мысли и заметки": "Thoughts and notes", "Ничего не теряется": "Nothing gets lost",
  "Фиксируй важное рядом с контекстом: короткие наблюдения, большие идеи и промежуточные выводы.": "Keep important things close to their context: quick observations, big ideas and work-in-progress thoughts.",
  "Порядок в хаосе": "Order in the chaos", "Ясность вместо хаоса": "Clarity over clutter",
  "Группируй материалы, создавай понятную структуру и превращай разрозненные фрагменты в цельную картину.": "Group materials, create a clear structure and turn scattered pieces into a coherent picture.",
  "Общее пространство": "Shared workspace", "Общий контекст": "Shared context",
  "Собирай рабочие материалы в одном месте, чтобы команда видела общую картину и двигалась в одном направлении.": "Keep work materials in one place so the team can see the full picture and move in the same direction.",
  "ВМЕСТЕ — ЗНАЧИТ БОЛЬШЕ": "BETTER TOGETHER", "Общая идея.": "One shared idea.", "Общее движение.": "One shared direction.",
  "Когда у команды есть общее пространство, проще делиться контекстом, обсуждать решения и двигаться от замысла к результату.": "With a shared workspace, it is easier to exchange context, discuss decisions and move from idea to outcome.",
  "На главную": "Home", "Назад": "Back", "Выбор раздела": "Choose a workspace",
  "Пространство": "Workspace", "Заметки": "Notes", "Идеи": "Ideas", "Планы": "Plans",
  "Моё пространство": "My workspace", "Открываем пространство…": "Opening workspace…",
  "Все заметки": "All notes", "Новая заметка": "New note", "Сохранить": "Save",
  "Поиск заметок": "Search notes", "Без названия": "Untitled", "Зашифрованная заметка": "Encrypted note",
  "Добавь заголовок или текст заметки.": "Add a title or note text.",
  "Supabase ещё не настроен. Проверь переменные окружения сайта.": "Supabase is not configured yet. Check the site's environment variables.",
  "Таблица заметок ещё не создана. Выполни SQL из файла supabase-notes.sql в Supabase.": "The notes table has not been created yet. Run the SQL from supabase-notes.sql in Supabase.",
  "Создать аккаунт": "Create account", "С возвращением": "Welcome back", "Проверь почту": "Check your inbox",
  "Остался один шаг до твоего пространства.": "One more step to your workspace.",
  "Сохраняй идеи и возвращайся к ним в любой момент.": "Save your ideas and come back to them anytime.",
  "Продолжай с того места, где остановился.": "Pick up where you left off.",
  "Придумайте пароль": "Create a password", "Пароль": "Password", "Email": "Email",
  "Мы отправили письмо со ссылкой для подтверждения на вашу почту.": "We've sent an email with a confirmation link.",
  "Открой письмо и перейди по ссылке, чтобы подтвердить аккаунт. После подтверждения ты сможешь выбрать раздел lnk67.": "Open the email and follow the link to confirm your account. Then you can choose an lnk67 workspace.",
  "Вернуться к регистрации": "Back to sign up", "Открыть доску": "Open board",
  "Впервые в lnk67? Создать аккаунт": "New to lnk67? Create an account",
  "Просто идеи. Одно пространство.": "Just ideas. One space.",
  "ВОЗМОЖНОСТИ LNK67": "WHAT LNK67 OFFERS",
  "Для команд": "For teams", "A space for everything": "A space for everything",
  "Canvas powered by Excalidraw": "Canvas powered by Excalidraw",
  "Загрузка": "Loading",
  "Открой заметку паролем перед сохранением.": "Unlock this note with its password before saving.",
  "У этой заметки отсутствуют данные шифрования.": "This note is missing encryption data.",
  "Загружаем заметки…": "Loading notes…", "Разделы": "Workspaces",
  "Заметка зашифрована": "This note is encrypted",
  "Содержимое доступно только после ввода пароля.": "Content is available after entering the password.",
  "Открыть заметку": "Unlock note", "Заметка открыта. Сохрани изменения, чтобы обновить шифротекст.": "Note unlocked. Save your changes to update the encrypted content.",
  "Твои заметки": "Your notes", "Записывай мысли, планы и всё, к чему захочешь вернуться.": "Write down thoughts, plans and anything you want to come back to.",
  "Создать заметку": "Create a note", "Проверяем вход в lnk67…": "Checking your lnk67 session…",
  "Выйти": "Log out",
  "Переключить тему": "Toggle theme", "Включить тёмную тему": "Enable dark theme", "Включить светлую тему": "Enable light theme",
  "Откройте заметку паролем перед сохранением.": "Unlock the note with its password before saving.",
  "Не удалось выполнить запрос. Попробуйте ещё раз.": "The request failed. Please try again.",
  "Создавай вместе": "Create together", "Возможности lnk67": "lnk67 features",
  "ВОЗМОЖНОСТИ": "FEATURES", "Всё для проекта": "Everything for your project",
  "Доска, заметки и файлы — в одном рабочем пространстве.": "Boards, notes and files in one workspace.",
  "ИНСТРУМЕНТЫ": "TOOLS", "Одна доска.": "One board.", "Все материалы.": "All your materials.",
  "Собери материалы и ход работы в одном месте. Начни с доски, а заметки и файлы добавляй по мере необходимости.": "Keep project materials and progress in one place. Start with a board, then add notes and files as you need them.",
  "Размещай идеи, заметки и материалы свободно — без ограничений готовым шаблоном.": "Arrange ideas, notes and materials freely, without being tied to a preset template.",
  "Соединяй элементы прямо на доске и сохраняй ход мысли, даже если проект разрастается.": "Connect items directly on the board and keep track of your thinking as the project grows.",
  "Заметки рядом с работой": "Notes alongside your work",
  "Фиксируй наблюдения и решения там, где они появились, с исходным контекстом под рукой.": "Capture observations and decisions where they come up, with their context close at hand.",
  "Файлы в одном месте": "Files in one place",
  "Храни материалы проекта рядом с доской и заметками, чтобы не искать их по разным сервисам.": "Keep project files alongside your board and notes instead of searching across services.",
  "История изменений": "Version history",
  "Возвращайся к предыдущим версиям заметки и восстанавливай нужную.": "Review previous versions of a note and restore the one you need.",
  "Папки и избранное": "Folders and favorites",
  "Собирай заметки по темам и закрепляй то, к чему нужно быстро вернуться.": "Group notes by topic and pin the ones you need to find quickly.",
  "НАЧНИ С ДОСКИ": "START WITH A BOARD", "Собери всё": "Keep everything", "в одном месте.": "in one place.",
  "Создай пространство, а заметки и файлы добавляй по мере работы.": "Create a workspace, then add notes and files as you work.",
  "Начать": "Get started",
  "РАБОЧЕЕ ПРОСТРАНСТВО": "WORKSPACE", "Куда продолжим?": "Where would you like to go?",
  "Выбери раздел. Все они работают с одним аккаунтом.": "Choose a section. They all use the same account.",
  "Свободный холст для идей и планов": "An open canvas for ideas and plans",
  "Материалы и документы проекта": "Project materials and documents",
  "Текстовые записи и быстрые мысли": "Long-form notes and quick thoughts",
  "К выбору раздела": "Back to workspaces",
  "Истекло время проверки авторизации.": "The sign-in check timed out.",
  "Добавить карточку": "Add a card", "Мини-карта доски": "Board minimap", "Мини-карта": "Minimap",
  "Название холста": "Board name", "Отменить переименование": "Cancel rename", "Сохранить название": "Save name",
  "Переименовать холст": "Rename board", "Перейти к выбранной области доски": "Go to the selected area of the board",
  "Ошибка сохранения": "Save failed", "Сохранено": "Saved", "Сохраняем…": "Saving…", "Повторить": "Retry",
  "Рабочее пространство lnk67": "lnk67 workspace", "Сменить тему": "Toggle theme",
  "В базе Supabase не найдена таблица user_boards. Открой Supabase → SQL Editor, выполни файл supabase/migrations/20261212110000_user_boards.sql из репозитория и обнови страницу. Данные доски не изменены.": "The user_boards table was not found in Supabase. Open Supabase → SQL Editor, run supabase/migrations/20261212110000_user_boards.sql from the repository, then refresh. Board data was not changed.",
  "Не удалось открыть доску. Проверь подключение к Supabase и авторизацию, затем обнови страницу. Данные не изменены.": "Could not open the board. Check your Supabase connection and sign-in, then refresh. No data was changed.",
  "Не удалось перенести локальную доску в облако. Локальная копия не удалена. Обнови страницу после восстановления соединения.": "Could not move the local board to the cloud. The local copy is still intact. Refresh after your connection is restored.",
  "Нет активной сессии для сохранения доски.": "There is no active session to save this board.",
  "Supabase не ответил за отведённое время. Мы увеличили время ожидания загрузки доски до 60 секунд. Проверь статус проекта Supabase и подключение, затем попробуй ещё раз. Данные не изменены.": "Supabase did not respond in time. The board load timeout has been increased to 60 seconds. Check your Supabase project and connection, then try again. No data was changed.",
  "ЛИЧНАЯ БИБЛИОТЕКА": "PERSONAL LIBRARY", "Центр файлов": "File library",
  "Все вложения из заметок — в одном месте, с быстрым переходом к исходной записи.": "All note attachments in one place, with a direct link back to each note.",
  "Найти файл или заметку": "Search files and notes", "Фильтр файлов": "Filter files", "Все": "All",
  "Изображения": "Images", "Документы": "Documents", "Архивы": "Archives", "Дата": "Date",
  "Сначала новые": "Newest first", "Сначала старые": "Oldest first", "Файлы и корзина": "Files and trash",
  "Файлы": "Files", "Корзина": "Trash", "Очистить корзину": "Empty trash", "Очищаем…": "Emptying…",
  "Загружаем файлы…": "Loading files…", "Проверяем доступ…": "Checking access…", "Размер неизвестен": "Unknown size",
  "В корзине": "In trash", "Заметка в корзине": "Note in trash", "Восстановить из корзины": "Restore from trash",
  "Удалить навсегда": "Delete permanently", "Скачать": "Download", "В корзину": "Move to trash",
  "Файлы не найдены": "No files found", "Корзина пуста": "Trash is empty", "Пока нет вложений": "No attachments yet",
  "Измени запрос или фильтр.": "Change your search or filter.", "Удалённые вложения появятся здесь.": "Deleted attachments will appear here.",
  "В этой категории пока нет файлов.": "There are no files in this category yet.",
  "Прикрепляй документы и изображения к заметкам — они появятся здесь.": "Attach documents and images to notes and they will appear here.",
  "Открыть заметки": "Open notes", "Ссылка удалена из корзины. Файл оставлен, потому что он используется в другой заметке.": "The trash entry was removed. The file remains because another note uses it.",
  "Ссылка удалена из корзины, но файл оставлен в хранилище: не удалось проверить другие ссылки.": "The trash entry was removed, but the file remains because its other references could not be checked.",
  "Не удалось подготовить скачивание.": "Could not prepare the download.", "Не удалось очистить корзину файлов.": "Could not empty the file trash.",
  "Импортировать заметки": "Import notes",
  "До 30 предыдущих версий заметки": "Up to 30 previous versions of this note", "Загружаем историю…": "Loading history…",
  "Восстановить": "Restore", "Восстановить эту версию? Текущее содержимое сохранится в истории.": "Restore this version? The current content will be saved in the history.",
  "История версий": "Version history", "Список": "List", "Папки": "Folders", "Ссылка на заметку": "Link to note",
  "Введи пароль.": "Enter your password.", "Введи пароль, который использовался при шифровании.": "Enter the password used to encrypt this note.",
  "Восстановить заметку": "Restore note", "Заметка по этой ссылке больше не существует.": "The note at this link no longer exists.",
  "История требует применения миграции supabase/migrations/20261212100000_note_history.sql.": "Version history requires the migration supabase/migrations/20261212100000_note_history.sql.",
  "Ничего не найдено": "Nothing found", "Здесь пока пусто": "Nothing here yet", "Нет подключения": "No connection",
  "Начни записывать…": "Start writing…", "Новое название папки": "New folder name", "Название папки": "Folder name",
  "Адрес ссылки (https:// или mailto:)": "Link address (https:// or mailto:)", "Вставить ссылку на заметку (можно также набрать [[)": "Insert a note link (or type [[)",
  "Поставь курсор в заметку, затем выбери ссылку на другую заметку.": "Place the cursor in the note, then choose another note to link.",
  "Добавить изображение": "Add image", "Прикрепить файл": "Attach file", "Открыть историю версий": "Open version history",
  "Пароль (не менее 8 символов)": "Password (at least 8 characters)", "Придумай пароль. Без него восстановить содержимое будет невозможно.": "Choose a password. Without it, the contents cannot be recovered.",
  "Отключить шифрование": "Turn off encryption", "Изменения ожидают сохранения": "Changes are waiting to be saved",
  "Подожди…": "Please wait…", "Подходящих заметок нет": "No matching notes",
  "Переместить заметку в корзину?": "Move this note to trash?", "Переместить в корзину": "Move to trash",
  "Файловый раздел ещё не настроен в базе данных. Примени миграцию supabase/migrations/20261212080000_note_attachments.sql в Supabase и обнови страницу.": "The file library is not set up in the database. Apply supabase/migrations/20261212080000_note_attachments.sql in Supabase, then refresh.",
  "lnk67 — главная": "lnk67 — home", "Файл": "File", "файл": "file", "файлов": "files",
  "Файлы lnk67": "lnk67 files", "Импорт…": "Importing…", "Фильтр заметок": "Filter notes",
  "Экспортировать": "Export", "Удалить": "Delete", "Удалить вложение": "Remove attachment",
  "Сначала сохраните заметку": "Save the note first",
  "Сначала создай обычную заметку": "Create a regular note first", "Зашифрованная версия": "Encrypted version", "Предыдущих версий пока нет.": "There are no previous versions yet.",
  "Эта заметка изменилась в другом окне. Обнови страницу и сохрани изменения ещё раз.": "This note changed in another window. Refresh and save your changes again.",
  "Примени миграцию заметок из supabase/migrations.": "Apply the notes migration from supabase/migrations.",
  "Ссылка должна начинаться с https://, http:// или mailto:.": "The link must start with https://, http:// or mailto:.",
  "Корзина очищена; часть вложений оставлена в хранилище, чтобы не удалить файлы, используемые другими заметками.": "Trash was emptied. Some attachments remain in storage because other notes still use them.",
  "Заметка удалена; часть вложений оставлена в хранилище, чтобы не удалить файлы с другими ссылками или из-за ошибки доступа.": "The note was deleted. Some attachments remain in storage because they may be used elsewhere or access could not be verified.",
  "Удалить папку «": "Delete the folder “", "»? Заметки останутся без папки.": "”? Its notes will remain without a folder.",
  "Переместить «": "Move “", "» из заметки «": "” from the note “", "» в корзину? Файл можно будет восстановить.": "” to trash? You can restore the file later.",
  "Удалить «": "Delete “", "» из корзины навсегда? Если файл используется в других заметках, там он останется.": "” from trash permanently? It will remain in other notes that use it.",
  "Удалить навсегда все ": "Permanently delete all ", " вложений из корзины? Используемые в других заметках файлы останутся.": " attachments from trash? Files used by other notes will remain.",
  "Не удалось обновить вложение. Обнови Центр файлов.": "Could not update the attachment. Refresh the file library.", "Не удалось обновить файл.": "Could not update the file.",
  "Ссылка удалена из корзины, но файл не удалось очистить из хранилища: ": "The trash entry was removed, but the file could not be removed from storage: ",
  "Корзина очищена не полностью: часть вложений или файлов не удалось удалить. Обнови страницу и повтори.": "Trash was only partly emptied. Some attachments or files could not be removed. Refresh and try again.",
  "Заметка больше недоступна.": "This note is no longer available.",
  "Переименовать": "Rename", "Закрыть": "Close", "Закрыть список": "Close list",
  "Навигация": "Navigation", "Закрыть меню": "Close menu", "Открыть меню": "Open menu",
  "Библиотека файлов": "File library",
  "Заметки не найдены": "No notes found", "Нет заметок": "No notes", "Папка пуста": "This folder is empty",
  "Добавить папку": "Add folder", "Создать папку": "Create folder", "Переименовать папку": "Rename folder",
  "Удалить папку": "Delete folder", "Переместить в папку": "Move to folder", "Без папки": "No folder",
  "Избранное": "Favorites", "Закреплённые": "Pinned", "Сохранение…": "Saving…",
  "Не сохранено": "Unsaved", "Офлайн": "Offline", "Показать заметки": "Show notes", "Список заметок": "Notes list",
  "Выбери заметку": "Choose a note", "Создай первую заметку": "Create your first note", "У тебя пока нет заметок.": "You don't have any notes yet.",
  "Жирный": "Bold", "Курсив": "Italic", "Подчёркнутый": "Underline", "Маркированный список": "Bulleted list", "Нумерованный список": "Numbered list",
  "Открыть": "Open",
  "Открепить заметку": "Unpin note", "Закрепить заметку": "Pin note", "В избранное": "Add to favorites", "Добавить в избранное": "Add to favorites",
  "Убрать из избранного": "Remove from favorites",
  "Поддерживаются PNG, JPG, JPEG, WEBP, GIF, PDF, TXT, DOCX, XLSX и ZIP.": "Supported formats: PNG, JPG, JPEG, WEBP, GIF, PDF, TXT, DOCX, XLSX and ZIP.",
  "Размер каждого файла не должен превышать 50 МБ.": "Each file must be smaller than 50 MB.", "Сессия истекла. Войди снова.": "Your session expired. Please sign in again.",
  "Сначала сохрани заметку, затем добавляй вложения.": "Save the note before adding attachments.", "Не удалось прикрепить файл.": "Could not attach the file.",
  "Не удалось сохранить заметку.": "Could not save the note.", "Не удалось открыть заметку. Проверь пароль.": "Could not unlock the note. Check your password.",
  "Не удалось зашифровать заметку.": "Could not encrypt the note.", "Успешно импортировано заметок: ": "Successfully imported notes: ",
  "Импортировано: ": "Imported: ", ". Не удалось импортировать: ": ". Could not import: ", "ошибка импорта": "import error",
  "Формат не поддерживается. Используй MD, TXT, HTML или JSON.": "This format is not supported. Use MD, TXT, HTML or JSON.",
  "JSON не распознан как экспорт заметки lnk67.": "This JSON file is not a lnk67 note export.",
  "Удалить заметку и вложения навсегда?": "Permanently delete this note and its attachments?",
  "Заметка изменялась в другом окне. Обнови страницу и повтори действие.": "This note was changed in another window. Refresh and try again.",
  "Заметка изменилась в другом окне. Обнови страницу и повтори действие.": "This note was changed in another window. Refresh and try again.",
  "Не удалось очистить корзину.": "Could not empty the trash.", "Корзина уже изменилась в другом окне. Обнови страницу.": "The trash changed in another window. Refresh the page.",
};
const reverse = Object.fromEntries(Object.entries(translations).map(([ru, en]) => [en, ru]));

function translateTree(root: Node, locale: Locale) {
  const translateText = (node: Node) => {
    if (node.parentElement?.closest("[contenteditable=true], textarea, input, script, style")) return;
    const value = node.nodeValue ?? "";
    const trimmed = value.trim();
    const replacement = locale === "en" ? translations[trimmed] : reverse[trimmed];
    if (replacement && replacement !== trimmed) node.nodeValue = value.replace(trimmed, replacement);
  };
  if (root.nodeType === Node.TEXT_NODE) { translateText(root); return; }
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  let node: Node | null = root;
  while (node) {
    if (node.nodeType === Node.TEXT_NODE) translateText(node);
    if (node instanceof HTMLElement && !node.closest("[contenteditable=true], textarea, input, script, style")) {
      for (const attr of ["placeholder", "aria-label", "title"]) {
        const value = node.getAttribute(attr);
        if (!value) continue;
        const trimmed = value.trim();
        const replacement = locale === "en" ? translations[trimmed] : reverse[trimmed];
        if (replacement && replacement !== trimmed) node.setAttribute(attr, value.replace(trimmed, replacement));
      }
    }
    node = walker.nextNode();
  }
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [locale, setLocale] = useState<Locale>("ru");
  useEffect(() => {
    const legacyLanguage = window.localStorage.getItem("luno-language");
    const saved = window.localStorage.getItem("lnk-language") ?? legacyLanguage;
    if (legacyLanguage) window.localStorage.removeItem("luno-language");
    if (saved) {
      try { window.localStorage.setItem("lnk-language", saved); }
      catch (error) { console.warn("lnk could not persist language preference:", error); }
    }
    const initial: Locale = saved === "en" ? "en" : "ru";
    setLocale(initial);
    document.documentElement.lang = initial;
    translateTree(document.body, initial);
  }, []);
  useEffect(() => {
    document.documentElement.lang = locale;
    translateTree(document.body, locale);
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        record.addedNodes.forEach((node) => translateTree(node, locale));
        if (record.type === "characterData" && record.target.parentNode) translateTree(record.target.parentNode, locale);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [locale]);
  const toggle = useCallback(() => {
    setLocale((current) => {
      const next = current === "ru" ? "en" : "ru";
      try { window.localStorage.setItem("lnk-language", next); }
      catch (error) { console.warn("lnk could not persist language preference:", error); }
      return next;
    });
  }, []);
  const value = useMemo(() => ({ locale, toggle }), [locale, toggle]);
  return <LanguageContext.Provider value={value}>
    {children}
    {pathname !== "/" && <button className="language-toggle" type="button" onClick={toggle} aria-label={locale === "ru" ? "Switch to English" : "Переключить на русский"}>{locale === "ru" ? "EN" : "RU"}</button>}
  </LanguageContext.Provider>;
}

export function useLanguage() { return useContext(LanguageContext); }
