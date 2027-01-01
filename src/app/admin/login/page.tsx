"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, ArrowLeft, AlertCircle } from "lucide-react";
import { CraveLogo } from "@/components/brand/CraveLogo";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const configured = isSupabaseConfigured();

  React.useEffect(() => {
    if (new URLSearchParams(window.location.search).get("error") === "unauthorized") {
      setError("Admin access requires an active team account with an assigned role.");
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!configured) {
      setError("Supabase is not configured yet. Please add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError) {
        setError(signInError.message);
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to sign in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#D51519] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#FFF9E7] rounded-3xl border-[4px] border-[#000000] poster-shadow-black p-6 sm:p-8">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="bg-[#000000] px-4 py-2 rounded-xl mb-4">
            <CraveLogo variant="nav" />
          </div>
          <h1 className="font-display text-3xl text-[#000000]">ADMIN STUDIO LOGIN</h1>
          <p className="text-xs text-[#000000]/70 mt-1">
            Authorized team access only. Public registration is disabled.
          </p>
        </div>

        {!configured && (
          <div className="mb-5 p-3.5 rounded-xl bg-[#D51519]/10 border-2 border-[#D51519] text-xs text-[#000000] space-y-1">
            <p className="font-extrabold flex items-center gap-1.5 text-[#D51519]">
              <AlertCircle className="w-4 h-4" /> SUPABASE SETUP REQUIRED
            </p>
            <p>
              Copy <code className="font-bold">.env.example</code> to{" "}
              <code className="font-bold">.env.local</code> and follow{" "}
              <code className="font-bold">ADMIN_SETUP.md</code> to connect your database.
            </p>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-[#D51519] text-[#FFF9E7] text-xs font-bold flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-xs font-extrabold uppercase tracking-wider mb-1">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@thecraveclub.in"
              className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#000000] bg-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#D51519]"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-extrabold uppercase tracking-wider mb-1">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#000000] bg-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#D51519]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full font-display bg-[#000000] text-[#FFF9E7] hover:bg-[#D51519] py-3 rounded-xl text-lg tracking-wider transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <Lock className="w-4 h-4" />
            {loading ? "SIGNING IN..." : "SIGN IN TO STUDIO"}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t-2 border-dashed border-[#000000]/20 flex items-center justify-between text-xs font-bold">
          <Link href="/" className="inline-flex items-center gap-1 hover:text-[#D51519]">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Website
          </Link>

        </div>
      </div>
    </div>
  );
}
