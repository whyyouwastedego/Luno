"use client";

import { FormEvent, useEffect, useState } from "react";
import { ArrowRight, LoaderCircle, MailCheck } from "lucide-react";
import { Foot, Mast } from "./Frame";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "../lib/supabase/client";

type AuthPageProps = { mode: "signup" | "login" };
type Stage = "credentials" | "email-sent" | "complete";

function getDestination() {
  if (typeof window === "undefined") return "/select";
  const requested = new URLSearchParams(window.location.search).get("next");
  return requested?.startsWith("/") && !requested.startsWith("//")
    ? requested
    : "/select";
}

export default function AuthPage({ mode }: AuthPageProps) {
  const isSignup = mode === "signup";
  const router = useRouter();
  const [stage, setStage] = useState<Stage>("credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const saved =
      window.localStorage.getItem("lnk-theme") ??
      window.localStorage.getItem("luno-theme");
    if (saved) {
      try {
        window.localStorage.setItem("lnk-theme", saved);
      } catch (error) {
        console.warn("Could not migrate theme preference:", error);
      }
    }
    window.localStorage.removeItem("luno-theme");
    document.documentElement.dataset.theme =
      saved === "dark" ? "dark" : "light";

    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (active && data.session) router.replace(getDestination());
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (active && event === "SIGNED_IN" && session) {
          router.replace(getDestination());
        }
      },
    );

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [router]);

  async function handleCredentials(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError(
        "Supabase ещё не настроен. Проверьте NEXT_PUBLIC_SUPABASE_URL и NEXT_PUBLIC_SUPABASE_ANON_KEY в переменных окружения сайта.",
      );
      return;
    }

    setLoading(true);
    try {
      if (isSignup) {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/login?next=/select`,
          },
        });
        if (signUpError) throw signUpError;

        if (data.session) {
          router.replace("/select");
          return;
        }
        setStage("email-sent");
        setNotice(
          "Мы отправили письмо со ссылкой для подтверждения на вашу почту.",
        );
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) throw signInError;
        router.replace(getDestination());
      }
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Не удалось выполнить запрос. Попробуйте ещё раз.",
      );
    } finally {
      setLoading(false);
    }
  }

  const title =
    stage === "email-sent"
      ? "Проверь почту"
      : stage === "complete"
        ? "С возвращением"
        : isSignup
          ? "Создать аккаунт"
          : "С возвращением";

  const subtitle =
    stage === "email-sent"
      ? "Остался один шаг до твоего пространства."
      : isSignup
        ? "Сохраняй идеи и возвращайся к ним в любой момент."
        : "Продолжай с того места, где остановился.";

  return (
    <main className="auth-page">
      <Mast />

      <section
        className="auth-main"
        aria-label={isSignup ? "Регистрация" : "Вход"}
      >
        <div>
          <span className="kicker">lnk67</span>
          <h1 className="auth-title">{title}</h1>
          <p className="auth-lead">{subtitle}</p>
        </div>
        <div className="auth-form-wrap">
          {stage === "credentials" && (
            <form className="auth-form" onSubmit={handleCredentials}>
              <label className="auth-field">
                <span>Email</span>
                <input
                  type="email"
                  name="email"
                  placeholder="Email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </label>
              <label className="auth-field">
                <span>Пароль</span>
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
                {loading ? (
                  <LoaderCircle className="auth-spinner" size={16} />
                ) : (
                  <>
                    {isSignup ? "Создать аккаунт" : "Войти"}{" "}
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>
          )}

          {stage === "email-sent" && (
            <div className="auth-complete">
              <div className="auth-mail-icon">
                <MailCheck size={27} strokeWidth={1.4} />
              </div>
              <p className="auth-description">{notice}</p>
              <p className="auth-description">
                <strong>{email}</strong>
              </p>
              <p className="auth-description">
                Открой письмо и перейди по ссылке, чтобы подтвердить аккаунт.
                После подтверждения ты сможешь выбрать раздел lnk.
              </p>
              <button
                className="auth-text-button"
                type="button"
                onClick={() => {
                  setStage("credentials");
                  setError("");
                  setNotice("");
                }}
              >
                Вернуться к регистрации
              </button>
            </div>
          )}

          {stage === "complete" && (
            <div className="auth-complete">
              <p className="auth-description">
                {notice || "Перенаправляем в твоё пространство…"}
              </p>
              <Link className="auth-submit auth-home-button" href="/board">
                Открыть доску <ArrowRight size={15} />
              </Link>
            </div>
          )}

          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}
          {stage === "credentials" && (
            <div className="auth-below">
              <Link
                className="auth-switch"
                href={isSignup ? "/login" : "/signup"}
              >
                {isSignup
                  ? "Уже есть аккаунт? Войти"
                  : "Впервые в lnk67? Создать аккаунт"}{" "}
                <ArrowRight size={14} />
              </Link>
            </div>
          )}
        </div>
      </section>
      <Foot />
    </main>
  );
}
