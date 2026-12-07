"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { LockKeyhole, Mail, ArrowRight } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError("Invalid email or password. Please try again.");
      setLoading(false);
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      await supabase.auth.signOut();
      setError("Unable to verify your account.");
      setLoading(false);
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (
      profileError ||
      !profile ||
      !["admin", "editor", "moderator"].includes(profile.role)
    ) {
      await supabase.auth.signOut();
      setError("You do not have permission to access the CMS.");
      setLoading(false);
      return;
    }

    router.replace("/admin");
    router.refresh();
  }

  return (
    <main className="min-h-screen bg-[#080808] flex items-center justify-center px-5">
      <div className="w-full max-w-md">
        <div className="mb-10 text-center">
          <p className="text-[#b7ff35] font-black text-3xl tracking-tight">
            KIMNATION<span className="text-white">.</span>
          </p>
          <p className="mt-2 text-sm text-white/50">FAMZ CONTENT MANAGEMENT</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#111] p-8">
          <div className="mb-7">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#b7ff35]/10 text-[#b7ff35]">
              <LockKeyhole size={23} />
            </div>
            <h1 className="text-2xl font-bold text-white">Welcome back</h1>
            <p className="mt-2 text-sm text-white/50">
              Sign in to manage Kimnation Famz.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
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
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@kimnation.com"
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
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full bg-transparent py-3 text-white outline-none placeholder:text-white/25"
                />
              </div>
            </div>

            {error && (
              <p className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#b7ff35] py-3 font-bold text-black transition hover:bg-[#a5eb2b] disabled:opacity-50"
            >
              {loading ? "Signing in..." : "Sign in"}
              {!loading && <ArrowRight size={18} />}
            </button>
          </form>
        </div>

        <p className="mt-6 text-center text-xs text-white/30">
          Kimnation Famz · Administration Portal
        </p>
      </div>
    </main>
  );
}
