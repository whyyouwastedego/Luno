"use client";

import { FormEvent, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";

type AuthPageProps = { mode: "signup" | "login" };

export default function AuthPage({ mode }: AuthPageProps) {
  const isSignup = mode === "signup";
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const saved = window.localStorage.getItem("luno-theme");
    document.documentElement.dataset.theme = saved === "dark" ? "dark" : "light";
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("Регистрация и вход пока не подключены к сервису аккаунтов.");
  }

  return (
    <main className="auth-page">
      <header className="auth-header">
        <Link className="auth-brand" href="/" aria-label="Luno — главная">
          <span className="auth-brand-name">Luno</span>
          <span className="auth-brand-caption">пространство для идей</span>
        </Link>
        <Link className="auth-back" href="/">
          <ArrowLeft size={19} strokeWidth={1.8} />
          <span>Назад</span>
        </Link>
      </header>

      <section className="auth-main" aria-label={isSignup ? "Регистрация" : "Вход"}>
        <div className="auth-card">
          <form className="auth-form" onSubmit={handleSubmit}>
            <label className="auth-field">
              <span className="sr-only">Email</span>
              <input type="email" name="email" placeholder="Email" autoComplete="email" required />
            </label>
            <label className="auth-field">
              <span className="sr-only">Пароль</span>
              <input
                type="password"
                name="password"
                placeholder={isSignup ? "Придумайте пароль" : "Пароль"}
                autoComplete={isSignup ? "new-password" : "current-password"}
                minLength={8}
                required
              />
            </label>
            <button className="auth-submit" type="submit">{isSignup ? "Создать аккаунт" : "Войти"}</button>
            {notice && <p className="auth-notice" role="status">{notice}</p>}
          </form>
        </div>
        <div className="auth-below">
          <Link className="auth-switch" href={isSignup ? "/login" : "/signup"}>
            {isSignup ? "Уже есть аккаунт? Войти" : "Нет аккаунта? Создать"} <ArrowRight size={14} />
          </Link>
          <span className="auth-microcopy">Бесплатно · Начни за минуту</span>
        </div>
      </section>

      <footer className="auth-footer">
        <a href="mailto:hello@luno.space">Обратная связь</a>
        <span className="auth-footer-rule" />
      </footer>
    </main>
  );
}
