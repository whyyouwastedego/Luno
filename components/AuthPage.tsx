"use client";

import { FormEvent, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";

type AuthPageProps = { mode: "signup" | "login" };
type Stage = "credentials" | "verification" | "complete";

let supabaseClient: SupabaseClient | null = null;
function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  if (!supabaseClient) {
    supabaseClient = createClient(url, key, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
  }
  return supabaseClient;
}

export default function AuthPage({ mode }: AuthPageProps) {
  const isSignup = mode === "signup";
  const [stage, setStage] = useState<Stage>("credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem("luno-theme");
    document.documentElement.dataset.theme = saved === "dark" ? "dark" : "light";
  }, []);

  async function handleCredentials(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    const supabase = getSupabase();
    if (!supabase) {
      setError("Supabase ещё не настроен. Добавьте NEXT_PUBLIC_SUPABASE_URL и NEXT_PUBLIC_SUPABASE_ANON_KEY в переменные окружения сайта.");
      return;
    }
    setLoading(true);
    try {
      if (isSignup) {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (signUpError) throw signUpError;
        if (data.session) {
          setStage("complete");
          setNotice("Почта подтверждена. Аккаунт создан, вы вошли в Luno.");
        } else {
          setStage("verification");
          setNotice("Мы отправили шестизначный код на вашу почту.");
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) throw signInError;
        setStage("complete");
        setNotice("Вы успешно вошли в Luno.");
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Не удалось выполнить запрос. Попробуйте ещё раз.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    const supabase = getSupabase();
    if (!supabase) {
      setError("Supabase не настроен. Проверьте переменные окружения сайта.");
      return;
    }
    setLoading(true);
    try {
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: code.trim(),
        type: "signup",
      });
      if (verifyError) throw verifyError;
      setStage("complete");
      setNotice("Почта подтверждена. Аккаунт создан, вы вошли в Luno.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Неверный или просроченный код.");
    } finally {
      setLoading(false);
    }
  }

  async function resendCode() {
    const supabase = getSupabase();
    if (!supabase) {
      setError("Supabase не настроен. Проверьте переменные окружения сайта.");
      return;
    }
    setError("");
    setNotice("");
    setResending(true);
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
      });
      if (resendError) throw resendError;
      setNotice("Новый код отправлен на вашу почту.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Не удалось отправить код повторно.");
    } finally {
      setResending(false);
    }
  }

  const title = stage === "verification"
    ? "Проверь почту"
    : stage === "complete"
      ? "Готово"
      : isSignup ? "Создать аккаунт" : "С возвращением";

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
          <div className="auth-form-wrap">
            <h1 className="auth-title">{title}</h1>
            {stage === "credentials" && (
              <form className="auth-form" onSubmit={handleCredentials}>
                <label className="auth-field">
                  <span className="sr-only">Email</span>
                  <input type="email" name="email" placeholder="Email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
                </label>
                <label className="auth-field">
                  <span className="sr-only">Пароль</span>
                  <input
                    type="password"
                    name="password"
                    placeholder={isSignup ? "Придумайте пароль" : "Пароль"}
                    autoComplete={isSignup ? "new-password" : "current-password"}
                    minLength={8}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                  />
                </label>
                <button className="auth-submit" type="submit" disabled={loading}>
                  {loading ? <LoaderCircle className="auth-spinner" size={16} /> : isSignup ? "Продолжить" : "Войти"}
                </button>
              </form>
            )}

            {stage === "verification" && (
              <form className="auth-form auth-verify-form" onSubmit={handleVerify}>
                <p className="auth-description">Мы отправили код на <strong>{email}</strong>. Введи его ниже, чтобы подтвердить аккаунт.</p>
                <label className="auth-field">
                  <span className="sr-only">Код из письма</span>
                  <input className="auth-code-input" type="text" inputMode="numeric" autoComplete="one-time-code" placeholder="000000" maxLength={6} pattern="[0-9]{6}" value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} required />
                </label>
                <button className="auth-submit" type="submit" disabled={loading || code.length !== 6}>
                  {loading ? <LoaderCircle className="auth-spinner" size={16} /> : "Подтвердить почту"}
                </button>
                <button className="auth-text-button" type="button" onClick={resendCode} disabled={resending}>
                  {resending ? "Отправляем..." : "Отправить код ещё раз"}
                </button>
              </form>
            )}

            {stage === "complete" && (
              <div className="auth-complete">
                <p className="auth-description">{notice}</p>
                <Link className="auth-submit auth-home-button" href="/">Перейти на главную <ArrowRight size={15} /></Link>
              </div>
            )}

            {notice && stage !== "complete" && <p className="auth-notice" role="status">{notice}</p>}
            {error && <p className="auth-error" role="alert">{error}</p>}
          </div>
        </div>
        {stage === "credentials" && (
          <div className="auth-below">
            <Link className="auth-switch" href={isSignup ? "/login" : "/signup"}>
              {isSignup ? "Уже есть аккаунт? Войти" : "Нет аккаунта? Создать"} <ArrowRight size={14} />
            </Link>
            <span className="auth-microcopy">Бесплатно · Начни за минуту</span>
          </div>
        )}
        {stage === "verification" && (
          <div className="auth-below">
            <button className="auth-switch auth-text-button" type="button" onClick={() => { setStage("credentials"); setCode(""); setError(""); setNotice(""); }}>
              <ArrowLeft size={14} /> Изменить почту
            </button>
          </div>
        )}
      </section>

      <footer className="auth-footer">
        <a href="mailto:hello@luno.space">Обратная связь</a>
        <span className="auth-footer-rule" />
      </footer>
    </main>
  );
}
