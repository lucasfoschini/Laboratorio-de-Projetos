"use client";

import { useRef, useState, useEffect } from "react";
import { Bold, Italic, Strikethrough, Code } from "lucide-react";
import { cn } from "@/lib/utils";

interface RichTextareaProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  minRows?: number;
  className?: string;
  textareaClassName?: string;
  required?: boolean;
  name?: string;
}

const TOOLS = [
  { icon: Bold,          label: "Negrito",  before: "**", after: "**" },
  { icon: Italic,        label: "Itálico",  before: "*",  after: "*"  },
  { icon: Strikethrough, label: "Tachado",  before: "~~", after: "~~" },
  { icon: Code,          label: "Código",   before: "`",  after: "`"  },
] as const;

function applyFormat(
  textarea: HTMLTextAreaElement,
  before: string,
  after: string,
  onChange: (v: string) => void
) {
  const start  = textarea.selectionStart;
  const end    = textarea.selectionEnd;
  const text   = textarea.value;
  const sel    = text.slice(start, end);

  // Toggle: se já tem a marcação ao redor, remove; senão, adiciona
  const before_ = text.slice(start - before.length, start);
  const after_  = text.slice(end, end + after.length);
  if (before_ === before && after_ === after) {
    const newText = text.slice(0, start - before.length) + sel + text.slice(end + after.length);
    onChange(newText);
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start - before.length, end - before.length);
    });
  } else {
    const newText = text.slice(0, start) + before + sel + after + text.slice(end);
    onChange(newText);
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start + before.length, end + before.length);
    });
  }
}

export function RichTextarea({
  value,
  onChange,
  placeholder,
  rows = 4,
  minRows = 4,
  className,
  textareaClassName,
  required,
  name,
}: RichTextareaProps) {
  const ref     = useRef<HTMLTextAreaElement>(null);
  const [focused, setFocused] = useState(false);

  // Auto-resize: cresce conforme o conteúdo
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    const lineHeight = parseInt(getComputedStyle(el).lineHeight) || 20;
    const minH = lineHeight * minRows + 24; // padding
    el.style.height = `${Math.max(el.scrollHeight, minH)}px`;
  }, [value, minRows]);

  return (
    <div className={cn("flex flex-col", className)}>
      {/* ── Toolbar ── */}
      <div
        className={cn(
          "flex items-center gap-0.5 px-2 py-1 rounded-t border border-b-0 bg-ink/[0.03] transition-colors duration-200",
          focused ? "border-signal" : "border-line-strong"
        )}
      >
        {TOOLS.map(({ icon: Icon, label, before, after }) => (
          <button
            key={label}
            type="button"
            title={label}
            aria-label={label}
            onMouseDown={(e) => {
              e.preventDefault(); // mantém o foco no textarea
              if (ref.current) applyFormat(ref.current, before, after, onChange);
            }}
            className="w-11 h-11 sm:w-8 sm:h-8 inline-flex items-center justify-center rounded text-muted hover:text-ink hover:bg-ink/[0.08] transition-colors duration-200"
          >
            <Icon size={14} />
          </button>
        ))}
        <span className="ml-auto font-mono text-[10px] text-muted pr-1 hidden sm:block select-none">
          **negrito** *itálico*
        </span>
      </div>

      {/* ── Textarea ── */}
      <textarea
        ref={ref}
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={rows}
        required={required}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{ overflowY: "hidden" }}
        className={cn(
          "w-full rounded-b border border-t-0 p-3 text-sm text-ink placeholder:text-faint resize-y outline-none transition-colors bg-surface",
          focused
            ? "border-signal ring-2 ring-signal/25"
            : "border-line-strong hover:border-ink/60",
          textareaClassName
        )}
      />
    </div>
  );
}
