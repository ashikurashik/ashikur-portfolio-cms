"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export default function LoginPage() {
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false); const router = useRouter();
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError("");
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(fd)) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error || "Login failed"); setBusy(false); return; }
    router.push("/admin"); router.refresh();
  }
  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <form onSubmit={submit} className="glass rounded-3xl p-8 w-full max-w-md space-y-5">
        <h1 className="text-2xl font-bold text-white">Admin Login</h1>
        <p className="text-sm text-gray-400">No admin yet? Go to <a href="/admin/setup" className="text-accent">/admin/setup</a> first.</p>
        <input name="email" type="email" required placeholder="Admin email" className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/15 text-white" />
        <input name="password" type="password" required placeholder="Password" className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/15 text-white" />
        {error && <p className="text-red-400 text-sm">{error}</p>}
        <button disabled={busy} className="w-full py-3 rounded-xl bg-gradient-to-r from-primary to-accent text-white font-bold">{busy ? "Logging in..." : "Log in"}</button>
        <a href="/" className="block text-center text-sm text-gray-400">← Back to public site</a>
      </form>
    </div>
  );
}
