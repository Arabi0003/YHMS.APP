"use client";

import { FormEvent, useState } from "react";
import { useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import Image from "next/image";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  Eye,
  EyeOff,
  ShieldCheck,
  LockKeyhole,
  Mail,
  LoaderCircle,
  Languages,
} from "lucide-react";

export default function LoginForm() {
  const locale = useLocale();
  const router = useRouter();
  const isArabic = locale === "ar";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const copy = isArabic
    ? {
        title: "\u0645\u0631\u062d\u0628\u064b\u0627 \u0628\u0639\u0648\u062f\u062a\u0643",
        subtitle: "\u0628\u0648\u0627\u0628\u0629 \u0627\u0644\u0645\u0633\u0624\u0648\u0644 \u0627\u0644\u0623\u0639\u0644\u0649",
        email: "\u0627\u0644\u0628\u0631\u064a\u062f \u0627\u0644\u0625\u0644\u0643\u062a\u0631\u0648\u0646\u064a",
        password: "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631",
        emailPlaceholder: "\u0623\u062f\u062e\u0644 \u0628\u0631\u064a\u062f\u0643 \u0627\u0644\u0625\u0644\u0643\u062a\u0631\u0648\u0646\u064a",
        passwordPlaceholder: "\u0623\u062f\u062e\u0644 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631",
        button: "\u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062f\u062e\u0648\u0644",
        signingIn: "\u062c\u0627\u0631\u064d \u0627\u0644\u062a\u062d\u0642\u0642...",
        protected: "\u0645\u0646\u0637\u0642\u0629 \u0645\u062d\u0645\u064a\u0629 \u0644\u0644\u0645\u0633\u0624\u0648\u0644\u064a\u0646 \u0627\u0644\u0623\u0639\u0644\u0649 \u0641\u0642\u0637",
        footer: "\u0646\u0638\u0627\u0645 \u064a\u0627\u0644\u064a\u0631\u064a\u0645\u0627 \u0644\u0625\u062f\u0627\u0631\u0629 \u062d\u0641\u0638 \u0627\u0644\u0642\u0631\u0622\u0646 \u0627\u0644\u0643\u0631\u064a\u0645",
        invalid: "\u062a\u0639\u0630\u0631 \u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062f\u062e\u0648\u0644. \u064a\u0631\u062c\u0649 \u0627\u0644\u062a\u062d\u0642\u0642 \u0645\u0646 \u0628\u064a\u0627\u0646\u0627\u062a \u0627\u0644\u062f\u062e\u0648\u0644 \u0648\u062d\u0627\u0644\u0629 \u0627\u0644\u062d\u0633\u0627\u0628.",
        notAdmin: "\u0647\u0630\u0627 \u0627\u0644\u062d\u0633\u0627\u0628 \u0644\u0627 \u064a\u0645\u0644\u0643 \u0635\u0644\u0627\u062d\u064a\u0629 \u0627\u0644\u0645\u0633\u0624\u0648\u0644 \u0627\u0644\u0623\u0639\u0644\u0649.",
        config: "\u0625\u0639\u062f\u0627\u062f\u0627\u062a Supabase \u063a\u064a\u0631 \u0645\u0643\u062a\u0645\u0644\u0629. \u062a\u062d\u0642\u0642 \u0645\u0646 \u0645\u0644\u0641 .env.local.",
      }
    : {
        title: "Welcome back",
        subtitle: "Super Administrator Portal",
        email: "Email address",
        password: "Password",
        emailPlaceholder: "Enter your email address",
        passwordPlaceholder: "Enter your password",
        button: "Sign in securely",
        signingIn: "Verifying access...",
        protected: "Protected area \u2022 Super Administrators only",
        footer: "Yalerima Hifz Management System",
        invalid: "Sign-in failed. Check your credentials and account status.",
        notAdmin: "This account does not have Super Administrator access.",
        config: "Supabase is not configured. Check your .env.local file.",
      };

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const supabase = getSupabaseBrowserClient();

    if (!supabase) {
      console.error("[YHMS auth] Supabase client initialization failed. Check public environment variables in the browser build.");
      setError(copy.config);
      return;
    }

    setLoading(true);

    try {
      const { data, error: signInError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (signInError || !data.user) {
        console.error("[YHMS auth] Sign-in failed:", signInError?.message ?? "No user returned");
        setError(copy.invalid);
        return;
      }

      const { data: roleRow, error: roleError } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", data.user.id)
        .maybeSingle();

      if (roleError || roleRow?.role !== "super_admin") {
        console.error("[YHMS auth] Role check failed:", roleError?.message ?? "Role is not super_admin");
        setError(copy.notAdmin);
        await supabase.auth.signOut();
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setError(copy.invalid);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      lang={locale}
      dir={isArabic ? "rtl" : "ltr"}
      className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-[#08090d] px-4 py-8 text-white sm:px-6"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-blue-600/35 blur-3xl" />
        <div className="absolute -bottom-28 -right-20 h-96 w-96 rounded-full bg-red-600/30 blur-3xl" />
        <div className="absolute left-1/2 top-1/2 h-[34rem] w-[34rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-500/10 blur-3xl" />

        <Image
          src="/YalerimaHifzManagement.png"
          alt=""
          aria-hidden="true"
          width={700}
          height={700}
          priority
          className="absolute left-1/2 top-1/2 w-[min(60vw,360px)] -translate-x-1/2 -translate-y-1/2 object-contain opacity-10"
        />

        <div className="absolute inset-0 bg-black/40" />
      </div>

      <section className="relative mx-auto w-[min(92vw,430px)] max-w-[430px]">
        <div className="rounded-[28px] border border-white/15 bg-gradient-to-br from-[#292a31] via-[#17181d] to-[#0b0c10] p-6 shadow-[0_10px_0_#050506,0_30px_70px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.18)] sm:p-8">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="mb-4 flex h-[68px] w-[68px] items-center justify-center overflow-hidden rounded-[22px] border border-white bg-white p-2 shadow-[0_7px_0_#cbd5e1,0_15px_30px_rgba(0,0,0,0.4)]">
              <Image
                src="/YalerimaHifzManagement.png"
                alt="Yalerima Hifz"
                width={64}
                height={64}
                priority
                className="h-full w-full object-contain"
              />
            </div>

            <h1 className="text-[27px] font-bold tracking-tight text-white">
              {copy.title}
            </h1>
            <p className="mt-1 text-sm font-medium text-slate-400">
              {copy.subtitle}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="mb-1.5 block text-xs font-semibold tracking-wide text-slate-300"
              >
                {copy.email}
              </label>
              <div className="flex h-12 items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 shadow-inner transition focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/20">
                <Mail size={17} className="shrink-0 text-blue-600" />
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder={copy.emailPlaceholder}
                  className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="mb-1.5 block text-xs font-semibold tracking-wide text-slate-300"
              >
                {copy.password}
              </label>
              <div className="flex h-12 items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 shadow-inner transition focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/20">
                <LockKeyhole size={17} className="shrink-0 text-blue-600" />
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={copy.passwordPlaceholder}
                  className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="shrink-0 rounded-md p-1 text-slate-500 transition hover:bg-blue-50 hover:text-blue-700"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-rose-200/40 bg-rose-500/15 px-3 py-2.5 text-sm text-white"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-blue-500 to-blue-700 px-4 text-sm font-bold text-white shadow-[0_5px_0_#173d91,0_12px_24px_rgba(37,99,235,0.28),inset_0_1px_0_rgba(255,255,255,0.3)] transition hover:-translate-y-0.5 hover:brightness-110 active:translate-y-1 focus:outline-none focus:ring-2 focus:ring-white/80 disabled:cursor-not-allowed disabled:opacity-65"
            >
              {loading ? (
                <LoaderCircle size={18} className="animate-spin" />
              ) : (
                <ShieldCheck size={18} />
              )}
              {loading ? copy.signingIn : copy.button}
            </button>
          </form>

          <div className="mt-5 flex items-center justify-center gap-2 text-center text-[11px] text-white/80">
            <LockKeyhole size={13} />
            {copy.protected}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-2 gap-y-2 text-center text-[11px] text-slate-400">
          <Languages size={14} />
          <span>{copy.footer}</span>
          <span aria-hidden="true" className="text-red-500">{"\u2022"}</span>
          <a
            href={isArabic ? "/en/login" : "/ar/login"}
            className="font-semibold text-white underline decoration-white/40 underline-offset-4 transition hover:decoration-white"
          >
            {isArabic ? "English" : "\u0627\u0644\u0639\u0631\u0628\u064A\u0629"}
          </a>
        </div>
        <p className="mt-3 text-center text-[11px] font-medium tracking-wide text-slate-500">Powered by Yalerima Technologies Limited</p>
      </section>
    </main>
  );
}