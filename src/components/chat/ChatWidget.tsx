"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { usePathname } from "next/navigation";
import { site } from "@/config/site";
import { scrollToId } from "@/lib/scroll";
import type { ChatAction } from "@/lib/chat";

type Msg = { role: "user" | "bot"; text: string; actions?: ChatAction[] };

const STARTERS = ["Tray prices?", "Nairobi delivery areas & fees", "How do I pay?", "Order on WhatsApp"];
const WATER_STARTERS = ["Kabudho Springs prices?", "500 ml vs 5 L vs 18 L", "Nairobi delivery areas & fees", "How do I pay?"];
const STORE = "meadowlay-chat";

/**
 * Floating product Q&A chat. Docked bottom-LEFT so it never collides with the WhatsApp button (bottom-right).
 * Answers come from /api/chat, which is grounded in src/config/site.ts.
 */
export default function ChatWidget() {
  const pathname = usePathname();
  const onWater = pathname === "/water";
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [pastHero, setPastHero] = useState(false);
  // Keep the launcher out of the way of the hero's order button.
  useEffect(() => {
    const check = () => {
      const footer = document.querySelector("footer")?.getBoundingClientRect();
      const inFooter = !!footer && footer.top < window.innerHeight - 60;
      if (onWater) {
        const qual = document.getElementById("quality")?.getBoundingClientRect();
        const inQualityMobile = window.innerWidth < 768 && !!qual && qual.top < window.innerHeight - 40 && qual.bottom > 120;
        setPastHero(!inFooter && !inQualityMobile);
        return;
      }
      const hero = document.getElementById("top");
      const track = document.querySelector(".eggs__track")?.getBoundingClientRect();
      const inCarton = !!track && track.top < window.innerHeight * 0.5 && track.bottom > window.innerHeight * 0.5;
      const ord = document.getElementById("order")?.getBoundingClientRect();
      const inOrder = !!ord && ord.top < window.innerHeight * 0.6 && ord.bottom > window.innerHeight * 0.4;
      setPastHero(!inFooter && !inCarton && !inOrder && (hero ? hero.getBoundingClientRect().bottom < window.innerHeight * 0.5 : window.scrollY > 320));
    };
    const raf = requestAnimationFrame(check);
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", check); window.removeEventListener("resize", check); };
  }, [pathname, onWater]);
  const tucked = !open && !pastHero;
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const restored = useRef(false);

  // restore this tab's conversation
  useEffect(() => {
    // deferred so the restore doesn't cascade renders
    const t = setTimeout(() => {
      try {
        const saved = sessionStorage.getItem(STORE);
        if (saved) setMsgs(JSON.parse(saved) as Msg[]);
      } catch {}
      restored.current = true;
    }, 0);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (restored.current) { try { sessionStorage.setItem(STORE, JSON.stringify(msgs.slice(-40))); } catch {} }
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgs, typing, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); launcherRef.current?.focus(); } };
    window.addEventListener("keydown", onKey);
    const t = setTimeout(() => { if (window.matchMedia("(pointer: fine)").matches) inputRef.current?.focus(); }, 250);
    return () => { window.removeEventListener("keydown", onKey); clearTimeout(t); };
  }, [open]);

  async function ask(text: string) {
    const q = text.trim();
    if (!q || typing) return;
    setInput("");
    setMsgs((m) => [...m, { role: "user", text: q }]);
    setTyping(true);
    let reply: Msg;
    try {
      const history = msgs.slice(-6).map((m) => ({ role: m.role === "user" ? "user" : "assistant", content: m.text }));
      const r = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: q, history }) });
      const j = (await r.json()) as { reply?: string; actions?: ChatAction[] };
      reply = r.ok && j.reply
        ? { role: "bot", text: j.reply, actions: j.actions }
        : { role: "bot", text: "Sorry, I couldn't answer just now. Please try again, or message us on WhatsApp." };
    } catch {
      reply = { role: "bot", text: "Sorry, I couldn't reach the farm just now. Please try again, or message us on WhatsApp." };
    }
    // keep the typing indicator visible briefly so replies feel natural
    setTimeout(() => { setTyping(false); setMsgs((m) => [...m, reply]); }, 550);
  }

  function onSubmit(e: FormEvent) { e.preventDefault(); ask(input); }

  function runAction(a: ChatAction) {
    if (a.kind === "order") {
      setOpen(false);
      setTimeout(() => scrollToId(onWater ? "water-order" : "order"), 50);
    }
  }

  const renderText = (text: string) =>
    text.split(/(https:\/\/wa\.me\/\S+)/g).map((part, i) =>
      part.startsWith("https://wa.me/") ? <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="underline">{part}</a> : <span key={i}>{part}</span>,
    );

  return (
    <>
      <button
        ref={launcherRef}
        type="button"
        data-chat-launcher
        tabIndex={tucked ? -1 : 0}
        aria-hidden={tucked || undefined}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="farm-chat"
        aria-label={
          open
            ? "Close the chat"
            : onWater
              ? "Ask Kabudho Springs"
              : "Open the chat: ask about eggs, prices and delivery"
        }
        className={
          onWater
            ? "group fixed bottom-4 right-4 z-40 grid h-11 w-11 place-items-center rounded-full border border-white/25 bg-[#0C355E] text-white shadow-[0_10px_24px_-10px_rgba(9,43,77,.6)] transition-[transform,opacity,background-color] duration-300 hover:bg-[#1B6BB5] " + (tucked ? "pointer-events-none translate-y-3 opacity-0" : "opacity-100")
            : "fixed bottom-4 left-4 z-[45] flex h-11 w-11 items-center justify-center gap-2 rounded-full bg-brown text-cream min-[761px]:w-auto min-[761px]:pl-3 min-[761px]:pr-4 shadow-[0_12px_30px_-10px_rgba(0,0,0,.55)] transition-[transform,opacity] duration-300 hover:scale-105 min-[761px]:bottom-6 min-[761px]:left-6 min-[761px]:h-12 " + (tucked ? "pointer-events-none translate-y-3 opacity-0" : "opacity-100")
        }
      >
        {open ? (
          <svg viewBox="0 0 24 24" width={onWater ? 20 : 24} height={onWater ? 20 : 24} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        ) : (
          <svg viewBox="0 0 24 24" width={onWater ? 21 : 24} height={onWater ? 21 : 24} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12a8.5 8.5 0 0 1-12.3 7.6L3.5 21l1.4-4.9A8.5 8.5 0 1 1 21 12z" /><circle cx="8.5" cy="12" r=".9" fill="currentColor" /><circle cx="12" cy="12" r=".9" fill="currentColor" /><circle cx="15.5" cy="12" r=".9" fill="currentColor" /></svg>
        )}
        {onWater ? (
          <span className="pointer-events-none absolute right-14 whitespace-nowrap rounded-full border border-[#DCE6F0] bg-white px-3 py-1 text-[12px] font-medium text-[#0C355E] opacity-0 shadow-sm transition-opacity duration-200 group-hover:opacity-100">
            {open ? "Close chat" : "Ask Kabudho Springs"}
          </span>
        ) : (
          <>
            <span className="hidden text-[14.5px] font-semibold min-[761px]:inline">{open ? "Close" : "Ask us"}</span>
          </>
        )}
      </button>

      <div
        id="farm-chat"
        data-chat-panel
        role="dialog"
        aria-label={onWater ? "Kabudho Springs chat" : site.name + " chat"}
        aria-hidden={!open}
        className={
          "fixed z-[46] flex max-h-[min(600px,calc(100dvh-132px))] flex-col overflow-hidden border shadow-[0_30px_70px_-24px_rgba(0,0,0,.55)] transition-[opacity,transform] duration-300 ease-[var(--ease)] " +
          (onWater
            ? "bottom-[68px] left-3 right-3 rounded-xl border-[#DCE6F0] bg-[#F4F8FC] text-[#0F172A] min-[561px]:left-auto min-[561px]:right-4 min-[561px]:w-[380px] "
            : "bottom-[88px] left-3 right-3 rounded-[22px] border-line bg-cream text-brown min-[561px]:left-6 min-[561px]:right-auto min-[561px]:w-[380px] min-[761px]:bottom-[104px] ") +
          (open ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0")
        }
      >
        <div className={"flex items-center gap-3 px-4 py-3.5 " + (onWater ? "bg-[#0C355E] text-white" : "bg-brown text-cream")}>
          <span className={"grid h-10 w-10 shrink-0 place-items-center rounded-full " + (onWater ? "bg-[#1B6BB5]" : "bg-accent")} aria-hidden="true">
            <svg viewBox="0 0 32 32" width="22" height="22"><path d="M16 4.5c-4.8 0-8.7 8.6-8.7 15.4a8.7 8.7 0 0 0 17.4 0C24.7 13.1 20.8 4.5 16 4.5z" fill={onWater ? "#FFFFFF" : "#33220F"} /></svg>
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-display text-[19px] leading-tight">{onWater ? "Kabudho Springs" : site.name}</p>
            <p className={"label text-[10.5px] " + (onWater ? "text-[#93C5FD]" : "text-cream/70")}>
              {onWater ? "Bottle sizes, wholesale & delivery" : "Ask about eggs, prices & delivery"}
            </p>
          </div>
          <button type="button" onClick={() => { setOpen(false); launcherRef.current?.focus(); }} aria-label="Close the chat" tabIndex={open ? 0 : -1} className="grid h-9 w-9 place-items-center rounded-full hover:bg-cream/10">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>

        <div ref={listRef} data-lenis-prevent className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
          <div className="max-w-[88%] rounded-2xl rounded-bl-md bg-white/70 px-3.5 py-2.5 text-[15px] leading-snug shadow-[inset_0_0_0_1px_var(--line)]">
            Hi! Welcome to {site.name}. Ask me about our trays and prices, delivery around Nairobi, payment or how to order.
          </div>
          {msgs.length === 0 && (
            <div className="flex flex-wrap gap-2 pt-1" aria-label="Suggested questions">
              {(onWater ? WATER_STARTERS : STARTERS).map((s) => (
                <button key={s} type="button" data-chat-chip tabIndex={open ? 0 : -1} onClick={() => ask(s)} className="min-h-[38px] rounded-full border-[1.5px] border-brown/30 px-3.5 text-[13.5px] font-medium transition-colors hover:bg-accent">
                  {s}
                </button>
              ))}
            </div>
          )}
          {msgs.map((m, i) => (
            <div key={i} className={m.role === "user" ? "flex justify-end" : "flex flex-col items-start gap-2"} data-chat-msg={m.role}>
              <div className={"max-w-[88%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-[15px] leading-snug " + (m.role === "user" ? "rounded-br-md bg-brown text-cream" : "rounded-bl-md bg-white/70 shadow-[inset_0_0_0_1px_var(--line)]")}>
                {renderText(m.text)}
              </div>
              {m.role === "bot" && m.actions && m.actions.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {m.actions.map((a) =>
                    a.kind === "order" ? (
                      <button key={a.label} type="button" tabIndex={open ? 0 : -1} onClick={() => runAction(a)} className="min-h-[36px] rounded-full bg-accent px-3.5 text-[13.5px] font-semibold hover:bg-accent-hover">{a.label}</button>
                    ) : a.kind === "link" ? (
                      <a key={a.label} href={a.href} tabIndex={open ? 0 : -1} className="inline-flex min-h-[36px] items-center rounded-full border-[1.5px] border-brown px-3.5 text-[13.5px] font-semibold text-brown no-underline hover:bg-brown hover:text-cream">{a.label}</a>
                    ) : (
                      <a key={a.label} href={a.href} target="_blank" rel="noopener noreferrer" tabIndex={open ? 0 : -1} className="inline-flex min-h-[36px] items-center rounded-full bg-[#25D366] px-3.5 text-[13.5px] font-semibold text-white no-underline">{a.label}</a>
                    ),
                  )}
                </div>
              )}
            </div>
          ))}
          {typing && (
            <div className="flex w-max items-center gap-1.5 rounded-2xl rounded-bl-md bg-white/70 px-3.5 py-3 shadow-[inset_0_0_0_1px_var(--line)]" data-chat-typing aria-label="Typing">
              {[0, 1, 2].map((i) => <span key={i} className="chat-dot h-2 w-2 rounded-full bg-brown/60" style={{ animationDelay: i * 0.15 + "s" }} />)}
            </div>
          )}
        </div>

        <form onSubmit={onSubmit} className="flex items-center gap-2 border-t border-line bg-white/40 px-3 py-2.5">
          <label htmlFor="chat-input" className="sr-only">Your question</label>
          <input
            ref={inputRef}
            id="chat-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your question…"
            autoComplete="off"
            maxLength={500}
            tabIndex={open ? 0 : -1}
            className="min-w-0 flex-1 rounded-full border-[1.5px] border-line bg-white/70 px-4 py-2.5 text-[16px] outline-none focus:border-brown"
          />
          <button type="submit" disabled={!input.trim() || typing} tabIndex={open ? 0 : -1} aria-label="Send" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brown text-cream disabled:opacity-50">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12l16-8-6 16-3-7-7-1z" /></svg>
          </button>
        </form>
      </div>
    </>
  );
}
