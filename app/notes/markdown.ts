import { marked } from "marked";
import TurndownService from "turndown";

function isImageSource(src: string) {
  if (/^data:image\/(?:jpeg|png|gif|webp|avif);base64,[a-z0-9+/]+=*$/i.test(src)) return true;
  try {
    const url = new URL(src);
    return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password;
  } catch {
    return false;
  }
}

export const photoExtension = /\.(?:png|jpe?g|gif|webp|avif)$/i;

function readPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export async function importMarkdown(raw: string, photos: File[]) {
  const text = raw.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const heading = /^#[ \t]+(.+)(?:\n|$)/.exec(text);
  const template = document.createElement("template");
  template.innerHTML = marked.parse(text.slice(heading?.[0].length ?? 0), { async: false });
  // The editor preserves whitespace. Ignore line breaks between Markdown blocks.
  for (const node of Array.from(template.content.childNodes)) {
    if (node.nodeType === Node.TEXT_NODE && !node.textContent?.trim()) node.remove();
  }
  for (const image of template.content.querySelectorAll("img")) {
    const src = image.getAttribute("src") || "";
    if (!src || /^(?:[a-z][\w+.-]*:|\/\/)/i.test(src)) continue;
    const name = decodeURIComponent(src.split(/[?#]/)[0].split(/[\\/]/).pop() || "");
    const matches = photos.filter(file => file.name === name);
    if (matches.length !== 1) {
      throw new Error("Выбери вместе с Markdown один файл с именем " + name);
    }
    const data = await readPhoto(matches[0]);
    if (!isImageSource(data)) throw new Error("Неподдерживаемое изображение: " + name);
    image.setAttribute("src", data);
  }
  return { title: heading?.[1].trim(), content: sanitizeNoteHtml(template.innerHTML) };
}

// Leave ordinary clipboard text and unresolved local paths to the native editor.
export function pastedImageMarkdown(text: string) {
  if (!text.includes("![")) return null;
  const html = marked.parseInline(text, { async: false });
  if (!html.includes("<img ")) return null;
  const clean = sanitizeNoteHtml(html);
  return clean.includes("<img ") ? clean : null;
}

export function exportMarkdown(html: string) {
  return new TurndownService({ headingStyle: "atx", codeBlockStyle: "fenced" })
    .keep(["u", "del"])
    .turndown(sanitizeNoteHtml(html));
}

export function sanitizeNoteHtml(value: string) {
  const parsed = document.createElement("template");
  parsed.innerHTML = value;
  const cleanTags = new Set(["P", "BR", "B", "STRONG", "I", "EM", "U", "UL", "OL", "LI", "BLOCKQUOTE", "CODE", "H1", "H2", "H3", "H4", "H5", "H6", "A", "PRE", "IMG", "HR", "DEL"]);
  const dropTags = new Set(["SCRIPT", "STYLE", "IFRAME", "OBJECT", "SVG", "MATH", "FORM"]);
  const copy = (source: Node, target: Node) => {
    for (const child of Array.from(source.childNodes)) {
      if (child.nodeType === Node.TEXT_NODE) { target.appendChild(document.createTextNode(child.textContent || "")); continue; }
      if (!(child instanceof Element)) continue;
      if (dropTags.has(child.tagName)) continue;
      const tag = child.tagName;
      const element = cleanTags.has(tag) ? document.createElement(tag.toLowerCase()) : document.createDocumentFragment();
      if (element instanceof HTMLImageElement) {
        const src = child.getAttribute("src")?.trim() || "";
        const alt = child.getAttribute("alt") || "";
        if (!isImageSource(src)) {
          target.appendChild(document.createTextNode(alt || "[изображение]"));
          continue;
        }
        element.alt = alt;
        if (child.hasAttribute("title")) element.title = child.getAttribute("title") || "";
        element.loading = "lazy";
        element.referrerPolicy = "no-referrer";
        element.src = src;
      }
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
  copy(parsed.content, result);
  return result.innerHTML;
}
