"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Modal sobre <dialog> nativo: focus trap, Esc, fundo inerte e retorno de foco vêm do navegador.
 * Mobile: vira folha presa à base.
 */
export function Modal({ open, onClose, title, label, size = "sm", children, footer }: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  /** Rótulo mono acima do título (ex.: "CONFIRMAÇÃO"). */
  label?: string;
  size?: "sm" | "md";
  children?: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
      aria-labelledby="modal-title"
      className={cn(
        "m-0 sm:m-auto mt-auto w-full max-w-none sm:max-w-[480px] p-0 bg-surface text-ink border border-line",
        "rounded-t-lg sm:rounded-lg shadow-card-lg backdrop:bg-ink/50 max-h-[90vh]",
        size === "md" && "sm:max-w-[640px]",
      )}
    >
      {open && (
        <div className="flex flex-col max-h-[90vh]">
          <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-3">
            <div>
              {label && <p className="label-mono text-muted mb-1">{label}</p>}
              <h2 id="modal-title" className="font-display font-semibold text-lg text-ink">{title}</h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar"
              className="-mr-2 -mt-1 w-11 h-11 inline-flex items-center justify-center rounded text-muted hover:text-ink hover:bg-sunken"
            >
              <X size={18} />
            </button>
          </div>
          <div className="px-5 pb-5 overflow-y-auto">{children}</div>
          {footer && <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 px-5 py-4 border-t border-line">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}
