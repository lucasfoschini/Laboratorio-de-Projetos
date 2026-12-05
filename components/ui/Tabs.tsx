"use client";

import { useRef } from "react";
import { cn } from "@/lib/utils";

export interface TabItem<K extends string> {
  key: K;
  label: string;
  count?: number;
  icon?: React.ReactNode;
}

/** Abas com sublinhado em laranja-sinal, rótulo mono e setas do teclado. */
export function Tabs<K extends string>({ items, value, onChange, className, ariaLabel }: {
  items: TabItem<K>[];
  value: K;
  onChange: (key: K) => void;
  className?: string;
  ariaLabel?: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (e: React.KeyboardEvent, i: number) => {
    const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const next = (i + dir + items.length) % items.length;
    refs.current[next]?.focus();
    onChange(items[next].key);
  };

  return (
    <div role="tablist" aria-label={ariaLabel} className={cn("flex gap-1 overflow-x-auto border-b border-line -mb-px", className)}>
      {items.map((t, i) => {
        const active = t.key === value;
        return (
          <button
            key={t.key}
            ref={(el) => { refs.current[i] = el; }}
            role="tab"
            type="button"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(t.key)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              "inline-flex items-center gap-2 h-11 px-3 shrink-0 border-b-2 label-mono transition-colors",
              active ? "border-signal text-ink" : "border-transparent text-muted hover:text-ink",
            )}
          >
            {t.icon}
            {t.label}
            {t.count != null && t.count > 0 && (
              <span className={cn("min-w-5 h-5 px-1 inline-flex items-center justify-center rounded-sm text-[10px]", active ? "bg-ink text-paper" : "bg-sunken text-ink")}>
                {t.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
