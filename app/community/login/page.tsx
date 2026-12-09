"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  LockKeyhole,
  Mail,
  User,
  ArrowRight,
  Users,
  Loader2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Mode = "login" | "signup";

export default function CommunityLoginPage() {
  const router = useRouter();

  const [mode, setMode] = useState<Mode>("login");
  const [displayName, setDisplayName] = useState("");
  const [chapter, setChapter] = useState("KWASU");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    setLoading(true);
    setError("");
    setNotice("");

    const supabase = createClient();

    try {
      if (mode === "signup") {
        const { data, error: signupError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              display_name: displayName.trim(),
              chapter,
            },
            emailRedirectTo: `${window.location.origin}/community/login`,
          },
        });

        if (signupError) {
          throw signupError;
        }

        setPassword("");
        setMode("login");

        if (data.session) {
          setNotice(
            "Registration successful. Your membership is awaiting administrator approval.",
          );
        } else {
          setNotice(
            "Registration received. Check your email to confirm your account. Your membership will then await administrator approval.",
          );
        }

        return;
      }

      // MEMBER LOGIN
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (loginError) {
        throw loginError;
      }

      if (!data.user) {
        throw new Error("Unable to verify your account.");
      }

      // CHECK EMAIL CONFIRMATION
      if (!data.user.email_confirmed_at) {
        await supabase.auth.signOut();

        throw new Error(
          "Your email address has not been confirmed. Please check your inbox and click the Supabase confirmation link.",
        );
      }

      // CHECK COMMUNITY MEMBERSHIP
      const { data: membership, error: membershipError } = await supabase
        .from("community_members")
        .select("status, display_name, chapter")
        .eq("user_id", data.user.id)
        .maybeSingle();

      if (membershipError) {
        throw new Error(`Membership lookup failed: ${membershipError.message}`);
      }

      if (!membership) {
        await supabase.auth.signOut();

        throw new Error(
          "No Kimnation membership record was found for this account. Please contact an administrator.",
        );
      }

      if (membership.status === "pending") {
        setPassword("");

        setNotice(
          "Your email is confirmed, but your Kimnation membership is awaiting administrator approval. You will be able to access the Community once approved.",
        );

        return;
      }

      if (membership.status === "suspended") {
        await supabase.auth.signOut();

        throw new Error(
          "Your community membership is suspended. Please contact an administrator.",
        );
      }

      if (membership.status !== "active") {
        await supabase.auth.signOut();

        throw new Error(
          "Your membership status is not recognised. Please contact an administrator.",
        );
      }

      // APPROVED MEMBER
      router.replace("/community");
      router.refresh();
    } catch (submitError) {
      console.error("Community authentication error:", submitError);

      setError(
        submitError instanceof Error
          ? submitError.message
          : "An unexpected authentication error occurred.",
      );
    } finally {
      setLoading(false);
    }
  }

  function changeMode(nextMode: Mode) {
    setMode(nextMode);
    setError("");
    setNotice("");
    setPassword("");
  }

  return (
    <main className="min-h-screen bg-[#080808] flex items-center justify-center px-5 py-12">
      <div className="w-full max-w-md">
        <div className="mb-9 text-center">
          <Link
            href="/"
            className="text-[#c6ff00] font-black text-3xl tracking-tight"
          >
            KIMNATION<span className="text-white">.</span>
          </Link>

          <p className="mt-2 text-sm text-white/50">THE FAMZ COMMUNITY</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#111] p-7 sm:p-8">
          <div className="mb-7">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#c6ff00]/10 text-[#c6ff00]">
              {mode === "signup" ? (
                <Users size={23} />
              ) : (
                <LockKeyhole size={23} />
              )}
            </div>

            <h1 className="text-2xl font-bold text-white">
              {mode === "signup" ? "Join the Famz" : "Welcome back"}
            </h1>

            <p className="mt-2 text-sm leading-6 text-white/50">
              {mode === "signup"
                ? "Create your Kimnation community account. Membership requires administrator approval."
                : "Sign in to access your Kimnation community membership."}
            </p>
          </div>

          <div className="mb-6 grid grid-cols-2 rounded-lg border border-white/10 bg-black p-1">
            <button
              type="button"
              onClick={() => changeMode("signup")}
              className={`rounded-md py-2 text-sm font-semibold transition ${
                mode === "signup"
                  ? "bg-[#c6ff00] text-black"
                  : "text-white/50 hover:text-white"
              }`}
            >
              Create account
            </button>

            <button
              type="button"
              onClick={() => changeMode("login")}
              className={`rounded-md py-2 text-sm font-semibold transition ${
                mode === "login"
                  ? "bg-[#c6ff00] text-black"
                  : "text-white/50 hover:text-white"
              }`}
            >
              Sign in
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {mode === "signup" && (
              <>
                <div>
                  <label className="mb-2 block text-sm text-white/70">
                    Your name or nickname
                  </label>

                  <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-black px-4">
                    <User size={17} className="text-white/40" />

                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={displayName}
                      onChange={(event) => setDisplayName(event.target.value)}
                      placeholder="e.g. Jade Malete"
                      className="w-full bg-transparent py-3 text-white outline-none placeholder:text-white/25"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm text-white/70">
                    Your chapter
                  </label>

                  <select
                    value={chapter}
                    onChange={(event) => setChapter(event.target.value)}
                    className="w-full rounded-lg border border-white/10 bg-black px-4 py-3 text-white outline-none"
                  >
                    <option value="KWASU">KWASU Chapter · Malete</option>

                    <option value="LAGOS">Lagos Chapter</option>
                  </select>
                </div>
              </>
            )}

            <div>
              <label className="mb-2 block text-sm text-white/70">
                Email address
              </label>

              <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-black px-4">
                <Mail size={17} className="text-white/40" />

                <input
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  className="w-full bg-transparent py-3 text-white outline-none placeholder:text-white/25"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm text-white/70">
                Password
              </label>

              <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-black px-4">
                <LockKeyhole size={17} className="text-white/40" />

                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="At least 8 characters"
                  autoComplete={
                    mode === "signup" ? "new-password" : "current-password"
                  }
                  className="w-full bg-transparent py-3 text-white outline-none placeholder:text-white/25"
                />
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm leading-6 text-red-400 break-words"
              >
                {error}
              </p>
            )}

            {notice && (
              <p
                role="status"
                className="rounded-lg border border-[#c6ff00]/20 bg-[#c6ff00]/10 p-3 text-sm leading-6 text-[#c6ff00]"
              >
                {notice}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#c6ff00] py-3 font-bold text-black transition hover:bg-[#b5ed00] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Please wait...
                </>
              ) : (
                <>
                  {mode === "signup" ? "Create community account" : "Sign in"}

                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>
        </div>

        <p className="mt-6 text-center text-xs text-white/35">
          Admin?{" "}
          <Link href="/admin/login" className="text-[#c6ff00] hover:underline">
            Sign in to Admin Studio
          </Link>
        </p>

        <p className="mt-3 text-center text-xs text-white/30">
          Kimnation Famz · One family. Two hubs.
        </p>
      </div>
    </main>
  );
}
