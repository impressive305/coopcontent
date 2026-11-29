"use client";

import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from "react";
import { AlertTriangle, HelpCircle } from "lucide-react";
import { Button, cx } from "./ui";

// The platform's own confirmation dialog, replacing the browser's window.confirm:
//   const confirm = useConfirm();
//   if (!(await confirm({ title: "حذف الفرصة؟", message: "...", confirmLabel: "حذف", tone: "danger" }))) return;
export type ConfirmOptions = {
  title: string;
  message?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  // "danger" for destructive or irreversible actions: red button, and focus starts on Cancel.
  tone?: "default" | "danger";
};

type Pending = ConfirmOptions & { resolve: (ok: boolean) => void };

const ConfirmContext = createContext<((options: ConfirmOptions) => Promise<boolean>) | null>(null);

export function useConfirm() {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error("useConfirm must be used within ConfirmProvider");
  return confirm;
}

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [pending, setPending] = useState<Pending | null>(null);

  const confirm = useCallback(
    (options: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        // A second request while one is open answers the first as cancelled.
        setPending((current) => {
          current?.resolve(false);
          return { ...options, resolve };
        });
      }),
    [],
  );

  const close = (ok: boolean) => {
    pending?.resolve(ok);
    setPending(null);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {pending && <Dialog {...pending} onClose={close} />}
    </ConfirmContext.Provider>
  );
}

function Dialog({ title, message, confirmLabel = "تأكيد", cancelLabel = "إلغاء", tone = "default", onClose }: ConfirmOptions & { onClose: (ok: boolean) => void }) {
  const titleId = useId();
  const messageId = useId();
  const dialog = useRef<HTMLDivElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const accept = useRef<HTMLButtonElement>(null);
  const danger = tone === "danger";
  // The latest onClose, so the keyboard handler is set up once per dialog.
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; });

  useEffect(() => {
    // Keep focus where the action was started, and give it back when the dialog closes.
    const previous = document.activeElement as HTMLElement | null;
    (danger ? cancel : accept).current?.focus();
    const onKey = (e: KeyboardEvent) => {
      // Escape closes this dialog only, not a side panel beneath it.
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeRef.current(false); }
      // Keep Tab inside the dialog.
      if (e.key === "Tab" && dialog.current) {
        const items = [...dialog.current.querySelectorAll<HTMLElement>("button")];
        const i = items.indexOf(document.activeElement as HTMLElement);
        const next = e.shiftKey ? (i <= 0 ? items.length - 1 : i - 1) : (i + 1) % items.length;
        e.preventDefault();
        items[next]?.focus();
      }
    };
    // Capture phase on window: runs before (and stops) the panels' own Escape handlers.
    window.addEventListener("keydown", onKey, true);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [danger]);

  const Icon = danger ? AlertTriangle : HelpCircle;
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center p-4">
      <button aria-label={cancelLabel} tabIndex={-1} className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={() => onClose(false)} />
      <div
        ref={dialog}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={message ? messageId : undefined}
        className="relative w-full max-w-md rounded-3xl border border-line bg-surface p-6 shadow-2xl"
      >
        <div className="flex gap-4">
          <span className={cx("grid size-11 shrink-0 place-items-center rounded-2xl", danger ? "bg-red-100 text-red-600 dark:bg-red-500/15 dark:text-red-300" : "bg-brand-soft text-brand")}>
            <Icon className="size-5" />
          </span>
          <div className="min-w-0 pt-1">
            <h2 id={titleId} className="text-lg font-bold leading-7">{title}</h2>
            {message && <div id={messageId} className="mt-1.5 text-sm leading-6 text-subtle">{message}</div>}
          </div>
        </div>
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <Button ref={cancel} variant="secondary" onClick={() => onClose(false)}>{cancelLabel}</Button>
          <Button ref={accept} variant={danger ? "danger" : "primary"} onClick={() => onClose(true)}>{confirmLabel}</Button>
        </div>
      </div>
    </div>
  );
}
