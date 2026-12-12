"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

type Locale = "ru" | "en";
const LanguageContext = createContext<{ locale: Locale; toggle: () => void }>({ locale: "ru", toggle: () => {} });

const translations: Record<string, string> = {
  "пространство для идей": "a space for ideas",
  "Возможности": "Features", "О Luno": "About Luno", "Обратная связь": "Contact",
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
  "Не нужно переключаться между десятками инструментов, чтобы увидеть целое. Собирай свой процесс в Luno.": "No need to switch between dozens of tools to see the whole picture. Build your workflow in Luno.",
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
  "Открой письмо и перейди по ссылке, чтобы подтвердить аккаунт. После подтверждения ты сможешь выбрать раздел Luno.": "Open the email and follow the link to confirm your account. Then you can choose a Luno workspace.",
  "Вернуться к регистрации": "Back to sign up", "Открыть доску": "Open board",
  "Впервые в Luno? Создать аккаунт": "New to Luno? Create an account",
  "Просто идеи. Одно пространство.": "Just ideas. One space.",
  "Нам доверяют команды из разных сфер": "Trusted by teams across industries",
  "ВОЗМОЖНОСТИ LUNO": "WHAT LUNO OFFERS",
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
  "Создать заметку": "Create a note", "Проверяем вход в Luno…": "Checking your Luno session…",
  "Бесконечный холст": "Infinite canvas", "Выйти": "Log out",
  "Переключить тему": "Toggle theme", "Включить тёмную тему": "Enable dark theme", "Включить светлую тему": "Enable light theme",
  "Откройте заметку паролем перед сохранением.": "Unlock the note with its password before saving.",
  "Добавь заголовок или текст заметки.": "Add a title or note text.",
  "Не удалось выполнить запрос. Попробуйте ещё раз.": "The request failed. Please try again.",
  "На главную": "Home", "Обратная связь": "Contact",
  "Сохраняй идеи и возвращайся к ним в любой момент.": "Save your ideas and return to them anytime.",
  "Остался один шаг до твоего пространства.": "One more step to your workspace.",
  "Просто идеи. Одно пространство.": "Just ideas. One space.",
  "Всё начинается": "It all starts",
  "Ничего не теряется": "Nothing gets lost",
  "От мысли к системе": "From thought to system",
  "Командный процесс": "Teamwork", "Общий контекст": "Shared context",
  "Создавай вместе": "Create together", "Возможности Luno": "Luno features",
};
const reverse = Object.fromEntries(Object.entries(translations).map(([ru, en]) => [en, ru]));

function translateTree(root: Node, locale: Locale) {
  const translateText = (node: Node) => {
    if (node.parentElement?.closest("[contenteditable=true], textarea, input, script, style")) return;
    const value = node.nodeValue ?? "";
    const trimmed = value.trim();
    const replacement = locale === "en" ? translations[trimmed] : reverse[trimmed];
    if (replacement) node.nodeValue = value.replace(trimmed, replacement);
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
        if (replacement) node.setAttribute(attr, value.replace(trimmed, replacement));
      }
    }
    node = walker.nextNode();
  }
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocale] = useState<Locale>("ru");
  useEffect(() => {
    const saved = window.localStorage.getItem("luno-language");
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
      window.localStorage.setItem("luno-language", next);
      return next;
    });
  }, []);
  const value = useMemo(() => ({ locale, toggle }), [locale, toggle]);
  return <LanguageContext.Provider value={value}>
    {children}
    <button className="language-toggle" type="button" onClick={toggle} aria-label={locale === "ru" ? "Switch to English" : "Переключить на русский"}>{locale === "ru" ? "EN" : "RU"}</button>
  </LanguageContext.Provider>;
}

export function useLanguage() { return useContext(LanguageContext); }
