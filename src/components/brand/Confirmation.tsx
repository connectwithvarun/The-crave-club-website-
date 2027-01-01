"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Archive, FileText, ImageIcon, RotateCcw, ShieldCheck, Trash2, X } from "lucide-react";

const icons = { delete: Trash2, archive: Archive, restore: RotateCcw, pdf: FileText, photo: ImageIcon, access: ShieldCheck };
type Confirmation = {
  icon: keyof typeof icons;
  title: string;
  message: ReactNode;
  action: string;
};

// Each page owns its pending decision. Leaving the page cancels the operation.
export function useConfirmation() {
  const [request, setRequest] = useState<Confirmation | null>(null);
  const pending = useRef<((accepted: boolean) => void) | null>(null);

  useEffect(() => () => {
    pending.current?.(false);
    pending.current = null;
  }, []);

  function ask(options: Confirmation) {
    if (pending.current) return Promise.resolve(false);
    return new Promise<boolean>(resolve => {
      pending.current = resolve;
      setRequest(options);
    });
  }

  function finish(accepted: boolean) {
    const resolve = pending.current;
    pending.current = null;
    setRequest(null);
    resolve?.(accepted);
  }

  const confirmation = request && createPortal(
    <ConfirmationDialog request={request} finish={finish} />, document.body
  );
  return { ask, confirmation };
}

function ConfirmationDialog({ request, finish }: { request: Confirmation; finish: (accepted: boolean) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const id = useId();
  const Icon = icons[request.icon];

  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    cancel.current?.focus({ preventScroll: true });
    return () => dialog.close();
  }, []);

  function decide(accepted: boolean) {
    ref.current?.close();
    finish(accepted);
  }

  return (
    <dialog ref={ref} aria-labelledby={id} aria-describedby={id + "-message"}
      onCancel={event => { event.preventDefault(); decide(false); }}
      onClick={event => { if (event.target === event.currentTarget) decide(false); }}
      className="m-auto w-[90vw] max-w-[440px] max-h-[90dvh] overflow-y-auto overscroll-contain rounded-2xl border-[3px] border-black bg-crave-cream p-0 text-black poster-shadow-black backdrop:bg-black/60"
    >
      <div>
        <div className="checkerboard-red-cream h-[30px] border-b-2 border-black" />
        <div className="p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-2.5">
            <span className="grid size-10 place-items-center rounded-xl border-2 border-black bg-crave-red text-crave-cream">
              <Icon aria-hidden="true" size={21} strokeWidth={2.5} />
            </span>
            <span className="font-display text-xl">The Crave Club</span>
            <button type="button" aria-label="Close confirmation" onClick={() => decide(false)}
              className="ml-auto grid size-10 cursor-pointer place-items-center rounded-full hover:bg-black/10">
              <X size={21} strokeWidth={2.5} />
            </button>
          </div>
          <h2 id={id} className="font-display text-3xl sm:text-4xl [overflow-wrap:anywhere]">{request.title}</h2>
          <div id={id + "-message"} className="mt-3 text-sm leading-relaxed text-black/80 [overflow-wrap:anywhere] whitespace-pre-line">
            {request.message}
          </div>
          <div className="mt-6 flex flex-wrap gap-2.5 font-display">
            <button ref={cancel} type="button" onClick={() => decide(false)}
              className="min-h-12 flex-1 cursor-pointer rounded-xl border-2 border-black px-4 py-3 uppercase transition-colors hover:bg-black hover:text-crave-cream focus-visible:outline-2 focus-visible:outline-offset-2">
              Cancel
            </button>
            <button type="button" onClick={() => decide(true)}
              className="min-h-12 grow cursor-pointer rounded-xl border-2 border-black bg-crave-red px-4 py-3 uppercase text-crave-cream transition-colors hover:bg-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black">
              {request.action}
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
