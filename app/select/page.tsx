"use client";

import { useEffect, useState } from "react";
import { Foot, IndexLinks, Mast } from "../../components/Frame";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "../../lib/supabase/client";

export default function SelectPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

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
    if (!supabase) {
      router.replace("/login?next=/select");
      return;
    }

    let active = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error || !data.session) {
        router.replace("/login?next=/select");
        return;
      }
      setAuthorized(true);
    });

    return () => {
      active = false;
    };
  }, [router]);

  if (!authorized) {
    return (
      <main className="select-loading" aria-label="Загрузка">
        <span />
      </main>
    );
  }

  return (
    <main className="select-page">
      <Mast privateArea />
      <section className="select-content">
        <div>
          <p className="kicker">РАБОЧЕЕ ПРОСТРАНСТВО</p>
          <h1>Куда продолжим?</h1>
        </div>
        <IndexLinks />
      </section>
      <Foot />
    </main>
  );
}
