"use client";
import { useState } from "react";
export default function ContactForm() {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setStatus("");
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(fd)) });
    const data = await res.json().catch(() => ({}));
    setStatus(res.ok ? "Your message has been sent successfully! I will contact you soon." : (data.error || "Failed to send message. Please try again."));
    if (res.ok) (e.target as HTMLFormElement).reset();
    setBusy(false);
  }
  const input = "w-full px-5 py-3.5 rounded-xl bg-white/5 border border-white/15 text-white placeholder-gray-500 focus:outline-none focus:border-accent";
  return (
    <form onSubmit={submit} className="space-y-6">
      <input type="text" name="website" className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <div><label className="block text-sm text-gray-300 mb-2">Your Name *</label><input name="name" required className={input} placeholder="Your name" /></div>
      <div className="grid sm:grid-cols-2 gap-6">
        <div><label className="block text-sm text-gray-300 mb-2">Phone</label><input name="phone" className={input} placeholder="+8801XXXXXXXXX" /></div>
        <div><label className="block text-sm text-gray-300 mb-2">Email Address *</label><input name="email" type="email" required className={input} placeholder="example@gmail.com" /></div>
      </div>
      <div><label className="block text-sm text-gray-300 mb-2">Subject</label><input name="subject" className={input} placeholder="Subject" /></div>
      <div><label className="block text-sm text-gray-300 mb-2">Your Message *</label><textarea name="message" rows={5} required className={input} placeholder="Write your project details or networking requirements here..." /></div>
      <button disabled={busy} className="w-full py-4 rounded-xl bg-gradient-to-r from-primary via-accent to-secondary text-white font-bold text-lg hover:opacity-90 disabled:opacity-50">{busy ? "Sending..." : "Send Message"}</button>
      {status && <p className="text-sm text-center text-accent">{status}</p>}
    </form>
  );
}
