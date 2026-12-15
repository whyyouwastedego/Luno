"use client";
import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { Foot, IndexLinks, Mast } from "../components/Frame";
import { useLanguage } from "../components/LanguageProvider";
import "./homepage.css";

function Diagram({ en }: { en: boolean }) {
  return (
    <svg
      className="diagram"
      viewBox="0 0 600 540"
      role="group"
      aria-label={en ? "Workspace tools" : "Инструменты"}
    >
      <defs>
        <pattern id="grid" width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="8" cy="8" r="1" fill="var(--page)" />
        </pattern>
        <pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse">
          <path d="M0 0V5" stroke="var(--accent-strong)" strokeWidth="2" />
        </pattern>
      </defs>
      <g
        fill="none"
        stroke="var(--muted)"
        strokeWidth=".8"
        strokeDasharray="4 5"
      >
        <path d="M45 115v280M261 219v298M477 115v280M261 4v280" />
      </g>
      {[
        {
          name: en ? "Board" : "Доска",
          url: "board",
          y: 380,
          fill: "var(--text)",
          drawing: (
            <>
              <rect width="270" height="270" fill="url(#grid)" />
              <g stroke="var(--page)" strokeWidth="2" fill="var(--text)">
                <path d="M35 220H137V110H230" fill="none" />
                <rect x="28" y="196" width="62" height="42" />
                <circle cx="137" cy="160" r="18" />
                <rect x="177" y="87" width="60" height="46" />
              </g>
            </>
          ),
        },
        {
          name: en ? "Files" : "Файлы",
          url: "files",
          y: 267,
          fill: "var(--accent)",
          drawing: (
            <>
              <path
                d="M30 50H116L135 70H236V228H30Z"
                fill="var(--surface)"
                stroke="var(--text)"
              />
              <path
                d="M30 228L50 104H256L236 228Z"
                fill="url(#hatch)"
                stroke="var(--text)"
              />
            </>
          ),
        },
        {
          name: en ? "Notes" : "Заметки",
          url: "notes",
          y: 154,
          fill: "var(--surface)",
          drawing: (
            <>
              <path d="M32 43H142" stroke="var(--text)" strokeWidth="13" />
              <path
                d="M32 79H231M32 97H231M32 115H170M32 163H231M32 181H215M32 199H151"
                stroke="var(--accent)"
                strokeWidth="4"
              />
              <path d="M215 32h22v22h-22z" fill="var(--text)" />
            </>
          ),
        },
      ].map(({ name, url, y, fill, drawing }) => (
        <a key={url} href={"/" + url} aria-label={name}>
          <g transform={"translate(45 " + y + ")"}>
            <path
              d="M0 0L216 108L432 0V6L216 114L0 6Z"
              fill="var(--accent-strong)"
              stroke="var(--text)"
            />
            <g transform="matrix(.8 -.4 .8 .4 0 0)">
              <rect
                width="270"
                height="270"
                fill={fill}
                stroke="var(--text)"
                strokeWidth="1.5"
              />
              {drawing}
            </g>
            <path d="M432 0h36" stroke="var(--muted)" />
            <circle cx="432" r="3" fill="var(--text)" />
            <text x="478" y="5" fill="currentColor">
              {name}
            </text>
          </g>
        </a>
      ))}
    </svg>
  );
}

export default function Home() {
  const en = useLanguage().locale === "en";
  return (
    <main className="sheet">
      <section className="cover">
        <Mast />
        <div className="hero">
          <div>
            <p className="kicker">
              {en ? "Personal workspace" : "Личное пространство"}
            </p>
            <h1>
              {en ? (
                <>
                  Your ideas.
                  <br />
                  One place.
                </>
              ) : (
                <>
                  Все идеи
                  <br />в одном месте.
                </>
              )}
            </h1>
            <p className="lead">
              {en
                ? "Write notes, keep files close and map out ideas on an infinite canvas."
                : "Веди заметки, храни файлы и связывай идеи на бесконечной доске."}
            </p>
            <Link href="/signup" className="primary">
              {en ? "Get started free" : "Начать бесплатно"}
              <ArrowUpRight size={20} />
            </Link>
          </div>
          <Diagram en={en} />
        </div>
        <a className="down kicker" href="#about">
          <ArrowDown size={18} />
          {en ? "Explore tools" : "К инструментам"}
        </a>
      </section>
      <section id="about">
        <h2>{en ? "What will you work on?" : "С чего начнём?"}</h2>
        <IndexLinks />
        <Link className="more" href="/features">
          {en ? "All features" : "Все возможности"} <ArrowUpRight size={18} />
        </Link>
      </section>
      <Foot />
    </main>
  );
}
