"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Image from "next/image";
import { X, Send, MessageCircle, Loader2, Minimize2, Maximize2 } from "lucide-react";
import { apiFetch } from "@/lib/api-client";

interface Msg { role: "user" | "bot"; text: string }

export default function YHMSChat({ locale = "en" }: { locale?: string }) {
  const ar = locale === "ar";
  const [open, setOpen] = useState(false);
  const [mini, setMini] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([
    { role: "bot", text: ar ? "\u0645\u0631\u062d\u0628\u0627! \u0623\u0646\u0627 \u0645\u0633\u0627\u0639\u062f YHMS \u0627\u0644\u0630\u0643\u064a. \u0643\u064a\u0641 \u064a\u0645\u0643\u0646\u0646\u064a \u0645\u0633\u0627\u0639\u062f\u062a\u0643\u061f" : "Hello! I'm the YHMS AI Assistant. How can I help you?" }
  ]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, typing]);
  useEffect(() => { if (open && !mini) inputRef.current?.focus(); }, [open, mini]);

  const send = useCallback(async () => {
    const text = input.trim();
    if (!text || typing) return;
    setInput("");
    setMsgs(p => [...p, { role: "user", text }]);
    setTyping(true);
    try {
      const res = await apiFetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, locale }),
      });
      const data = await res.json();
      setMsgs(p => [...p, { role: "bot", text: data.answer ?? (ar ? "\u062d\u062f\u062b \u062e\u0637\u0623." : "An error occurred.") }]);
    } catch {
      setMsgs(p => [...p, { role: "bot", text: ar ? "\u062a\u0639\u0630\u0631 \u0627\u0644\u0627\u062a\u0635\u0627\u0644." : "Connection failed." }]);
    }
    setTyping(false);
  }, [input, typing, locale, ar]);

  const pos = ar ? "left-4" : "right-4";

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} aria-label="Open chat"
        className={`fixed bottom-6 ${pos} z-50 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-blue-800 text-white shadow-lg shadow-blue-500/30 transition-all hover:scale-110 hover:shadow-xl hover:shadow-blue-500/40 active:scale-95`}>
        <span className="absolute inset-0 animate-ping rounded-full bg-blue-400/20" />
        <MessageCircle size={24} className="relative z-10" />
      </button>
    );
  }

  if (mini) {
    return (
      <button onClick={() => setMini(false)} aria-label="Expand chat"
        className={`fixed bottom-6 ${pos} z-50 flex h-12 items-center gap-2 rounded-full bg-gradient-to-br from-blue-600 to-blue-800 px-4 text-white shadow-lg transition-all hover:shadow-xl`}>
        <MessageCircle size={18} />
        <span className="text-sm font-medium">YHMS AI</span>
        <Maximize2 size={14} />
      </button>
    );
  }

  return (
    <div dir={ar ? "rtl" : "ltr"}
      className={`fixed bottom-6 ${pos} z-50 flex w-[min(92vw,400px)] flex-col overflow-hidden rounded-2xl border border-white/20 bg-white/80 shadow-2xl shadow-black/20 backdrop-blur-xl`}
      style={{ height: "min(80vh, 560px)" }}>

      <div className="flex items-center gap-3 border-b border-gray-200/50 bg-gradient-to-r from-blue-600 to-blue-800 px-4 py-3">
        <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-white p-1">
          <Image src="/YalerimaHifzManagement.png" alt="YHMS" width={32} height={32} className="h-full w-full object-contain" />
        </div>
        <div className="flex-1">
          <p className="text-sm font-bold text-white">YHMS AI Assistant</p>
          <p className="text-[10px] text-blue-200">{ar ? "\u0645\u0633\u0627\u0639\u062f \u0630\u0643\u064a" : "Smart Help"}</p>
        </div>
        <button onClick={() => setMini(true)} className="rounded-lg p-1.5 text-white/70 transition hover:bg-white/20 hover:text-white">
          <Minimize2 size={16} />
        </button>
        <button onClick={() => setOpen(false)} className="rounded-lg p-1.5 text-white/70 transition hover:bg-white/20 hover:text-white">
          <X size={16} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3">
        <div className="space-y-3">
          {msgs.map((m, i) => (
            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                m.role === "user"
                  ? "rounded-br-md bg-blue-600 text-white"
                  : "rounded-bl-md border border-gray-100 bg-white/90 text-gray-800 shadow-sm"
              }`}>
                {m.text}
              </div>
            </div>
          ))}
          {typing && (
            <div className="flex justify-start">
              <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-gray-100 bg-white/90 px-4 py-3 shadow-sm">
                <span className="h-2 w-2 animate-bounce rounded-full bg-blue-400" style={{ animationDelay: "0ms" }} />
                <span className="h-2 w-2 animate-bounce rounded-full bg-blue-400" style={{ animationDelay: "150ms" }} />
                <span className="h-2 w-2 animate-bounce rounded-full bg-blue-400" style={{ animationDelay: "300ms" }} />
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>
      </div>

      <div className="border-t border-gray-200/50 bg-white/60 px-3 py-2.5">
        <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex items-center gap-2">
          <input ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)}
            placeholder={ar ? "\u0627\u0643\u062a\u0628 \u0633\u0624\u0627\u0644\u0643..." : "Type your question..."}
            disabled={typing}
            className="flex-1 rounded-xl border border-gray-200 bg-white/80 px-3 py-2 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 disabled:opacity-50" />
          <button type="submit" disabled={typing || !input.trim()}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white transition hover:bg-blue-700 disabled:opacity-40">
            {typing ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
          </button>
        </form>
        <p className="mt-1.5 text-center text-[9px] text-gray-400">
          {ar ? "\u0645\u0633\u0627\u0639\u062f YHMS \u2022 \u064a\u0627\u0644\u064a\u0631\u064a\u0645\u0627 \u062a\u0643\u0646\u0648\u0644\u0648\u062c\u064a\u0627" : "YHMS Assistant \u2022 Yalerima Technologies"}
        </p>
      </div>
    </div>
  );
}