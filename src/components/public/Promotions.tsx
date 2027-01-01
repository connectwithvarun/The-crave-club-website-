"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check, Copy, TicketPercent, X } from "lucide-react";
import { CraveLogo } from "@/components/brand/CraveLogo";
import { promotionLink } from "@/lib/promotion-link";
import type { PromotionRecord } from "@/types/database";

function CopyCode({ code }: { code: string }) {
  const [state, setState] = useState<"ready" | "copied" | "manual">("ready");
  const text = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (state !== "copied") return;
    const timeout = setTimeout(() => setState("ready"), 2500);
    return () => clearTimeout(timeout);
  }, [state]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setState("copied");
    } catch {
      // Leave the code selected for manual copying if clipboard access is blocked.
      if (text.current) window.getSelection()?.selectAllChildren(text.current);
      setState("manual");
    }
  }

  return (
    <button type="button" onClick={copy} aria-label={"Copy promo code " + code}
      className="inline-flex min-h-11 max-w-full flex-wrap items-center justify-center gap-2 rounded-xl border-2 border-dashed border-current px-3 py-2 font-bold cursor-pointer hover:underline">
      <span ref={text} className="select-all tracking-wider [overflow-wrap:anywhere]">{code}</span>
      {state === "copied" ? <Check size={16} /> : <Copy size={16} />}
      <span role="status" className="text-xs">{state === "copied" ? "Copied!" : state === "manual" ? "Copy selected text" : "Copy"}</span>
    </button>
  );
}

function Offer({ promo, dismiss }: { promo: PromotionRecord; dismiss?: () => void }) {
  const href = promotionLink(promo.cta_url);
  const code = promo.promo_code?.trim();
  return (
    <article className="flex w-full flex-wrap items-center justify-center gap-3 text-center [overflow-wrap:anywhere]">
      {!dismiss && <span className="rounded-full bg-crave-red px-3 py-1 text-sm font-display text-crave-cream">Offer</span>}
      <div className={dismiss ? "w-full" : "min-w-0 max-w-full"}>
        <h2 className={dismiss ? "font-display text-3xl sm:text-4xl" : "text-sm font-extrabold sm:text-base"}>{promo.title}</h2>
        {promo.description && <p className="mt-1 whitespace-pre-line text-sm opacity-85">{promo.description}</p>}
      </div>
      {code && <CopyCode key={code} code={code} />}
      {href && <a href={href} onClick={dismiss}
        className="inline-flex min-h-11 max-w-full items-center justify-center gap-2 rounded-xl bg-crave-red px-4 py-2 font-display text-crave-cream hover:underline">
        <span>{promo.cta_label?.trim() || "View offer"}</span><ArrowUpRight className="size-4 shrink-0" />
      </a>}
    </article>
  );
}

type Props = { promotions: PromotionRecord[] };

export function PromotionBar({ promotions, placement }: Props & {
  placement: Exclude<PromotionRecord["placement"], "popup">;
}) {
  const offers = promotions.filter(p => p.placement === placement);
  if (!offers.length) return null;
  return (
    <section aria-label={placement === "announcement" ? "Top announcement" : "Special offers"}
      className={placement === "announcement" ? "mx-auto mb-4 w-full max-w-[1320px] rounded-2xl bg-black p-3 text-crave-cream" : "bg-black px-4 py-4 text-crave-cream"}>
      <div className="mx-auto max-w-[1320px] space-y-4">
        {offers.map(p => <Offer key={p.id} promo={p} />)}
      </div>
    </section>
  );
}

function dismissalKey(p: PromotionRecord) {
  return "crave:promo:" + JSON.stringify([p.id, p.starts_at, p.ends_at, p.title, p.description, p.promo_code, p.cta_label, p.cta_url]);
}

export function PromotionPopup({ promotions }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [offers, setOffers] = useState<PromotionRecord[]>([]);
  useEffect(() => {
    setOffers(promotions.filter(p => {
      if (p.placement !== "popup") return false;
      try { return !sessionStorage.getItem(dismissalKey(p)); }
      catch { return true; }
    }));
  }, [promotions]);

  useEffect(() => {
    const modal = dialog.current;
    if (!modal || !offers.length) return;
    modal.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      modal.close();
      document.body.style.overflow = overflow;
    };
  }, [offers]);

  function dismiss() {
    try {
      for (const offer of offers) sessionStorage.setItem(dismissalKey(offer), "1");
    } catch { /* The dialog can still close when browser storage is disabled. */ }
    dialog.current?.close();
    setOffers([]);
  }

  if (!offers.length) return null;
  return (
    <dialog ref={dialog} aria-label="Club offers"
      onCancel={e => { e.preventDefault(); dismiss(); }}
      onClick={e => { if (e.target === e.currentTarget) dismiss(); }}
      className="m-auto max-h-[90dvh] w-[90vw] max-w-md overflow-y-auto overscroll-contain rounded-2xl border-[3px] border-black bg-crave-cream p-0 text-black poster-shadow-black backdrop:bg-black/60">
      <div>
        <div className="flex justify-center border-b-2 border-black bg-black">
          <CraveLogo variant="nav" className="py-1.5" />
        </div>
        <div className="p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-2">
            <TicketPercent className="text-crave-red" />
            <span className="font-display text-xl">Club offers</span>
            <button type="button" aria-label="Close offers" onClick={dismiss}
              className="ml-auto grid size-10 cursor-pointer place-items-center rounded-full hover:bg-black/10"><X /></button>
          </div>
          <div className="divide-y-2 divide-black/15">
            {offers.map(p => <div key={p.id} className="py-4 first:pt-0 last:pb-0"><Offer promo={p} dismiss={dismiss} /></div>)}
          </div>
        </div>
      </div>
    </dialog>
  );
}
