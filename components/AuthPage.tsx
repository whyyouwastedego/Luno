"use client";

import { FormEvent, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, LoaderCircle, MailCheck } from "lucide-react";
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";

type AuthPageProps = { mode: "signup" | "login" };
type Stage = "credentials" | "email-sent" | "complete";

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
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem("luno-theme");
    document.documentElement.dataset.theme = saved === "dark" ? "dark" : "light";

    const supabase = getSupabase();
    if (!supabase) return;
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (active && data.session) {
        setStage("complete");
        setNotice("Вы успешно вошли в Luno.");
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "SIGNED_IN" && session) {
        setStage("complete");
        setNotice("Вы успешно вошли в Luno.");
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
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
          options: {
            emailRedirectTo: `${window.location.origin}/login`,
          },
        });
        if (signUpError) throw signUpError;

        if (data.session) {
          setStage("complete");
          setNotice("Аккаунт создан. Добро пожаловать в Luno!");
        } else {
          setStage("email-sent");
          setNotice("Мы отправили письмо со ссылкой для подтверждения на вашу почту.");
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

  const title = stage === "email-sent"
    ? "Проверь почту"
    : stage === "complete"
      ? "С возвращением"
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

            {stage === "email-sent" && (
              <div className="auth-complete">
                <MailCheck size={34} strokeWidth={1.35} />
                <p className="auth-description">{notice}</p>
                <p className="auth-description"><strong>{email}</strong></p>
                <p className="auth-description">Открой письмо от Supabase и перейди по ссылке, чтобы подтвердить аккаунт. Если письма нет, проверь папку «Спам».</p>
                <button className="auth-text-button" type="button" onClick={() => { setStage("credentials"); setError(""); setNotice(""); }}>
                  Вернуться к регистрации
                </button>
              </div>
            )}

            {stage === "complete" && (
              <div className="auth-complete">
                <p className="auth-description">{notice}</p>
                <Link className="auth-submit auth-home-button" href="/">Перейти на главную <ArrowRight size={15} /></Link>
              </div>
            )}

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
        {stage === "email-sent" && (
          <div className="auth-below">
            <span className="auth-microcopy">Письмо отправлено на указанный адрес</span>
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
