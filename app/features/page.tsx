"use client";
import Link from "next/link";
import { Plus, ArrowUpRight } from "lucide-react";
import { Foot, Mast } from "../../components/Frame";
import { useLanguage } from "../../components/LanguageProvider";
import "../homepage.css";
const items = [
  {
    title: "Бесконечный холст",
    text: "Размещай идеи, заметки и материалы свободно — без ограничений готовым шаблоном.",
  },
  {
    title: "Связи между идеями",
    text: "Соединяй элементы прямо на доске и сохраняй ход мысли, даже если проект разрастается.",
  },
  {
    title: "Заметки рядом с работой",
    text: "Фиксируй наблюдения и решения там, где они появились, с исходным контекстом под рукой.",
  },
  {
    title: "Файлы в одном месте",
    text: "Храни материалы проекта рядом с доской и заметками, чтобы не искать их по разным сервисам.",
  },
  {
    title: "История изменений",
    text: "Возвращайся к предыдущим версиям заметки и восстанавливай нужную.",
  },
  {
    title: "Папки и избранное",
    text: "Собирай заметки по темам и закрепляй то, к чему нужно быстро вернуться.",
  },
];

export default function FeaturesPage() {
  const en = useLanguage().locale === "en";
  return (
    <main className="sheet">
      <Mast />
      <section className="catalog">
        <h1>{en ? "Features" : "Возможности"}</h1>
        <div>
          {items.map((item, i) => (
            <details key={item.title} open={i === 0}>
              <summary>
                {item.title}
                <Plus />
              </summary>
              <p>{item.text}</p>
            </details>
          ))}
        </div>
      </section>
      <section id="start">
        <h2>{en ? "Ready to start?" : "Готов к работе?"}</h2>
        <Link className="primary" href="/signup">
          {en ? "Create workspace" : "Создать пространство"}
          <ArrowUpRight />
        </Link>
      </section>
      <Foot />
    </main>
  );
}
