"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { type UseFormRegisterReturn } from "react-hook-form";
import { Eye, EyeOff, Lock } from "lucide-react";
import { Logo, LogoMark } from "@/components/layout/Logo";
import { cn } from "@/lib/utils";

const STEPS = [
  { n: "01", title: "Explore", text: "Encontre projetos de extensão por área." },
  { n: "02", title: "Participe", text: "Candidate-se e colabore com professores." },
  { n: "03", title: "Acompanhe", text: "Veja o andamento e as publicações." },
];

const DOT_MASK: CSSProperties = {
  maskImage: "radial-gradient(ellipse 75% 65% at 30% 35%, #000 20%, transparent 75%)",
  WebkitMaskImage: "radial-gradient(ellipse 75% 65% at 30% 35%, #000 20%, transparent 75%)",
};

/** Delay de entrada escalonada (classe .rise). */
export const rise = (ms: number): CSSProperties => ({ ["--d" as string]: `${ms}ms` });

/** Tela dividida: marca à esquerda (lg+), formulário limpo e centrado à direita. */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-[calc(100vh-64px)] flex">
      <aside className="relative hidden lg:flex flex-col justify-between w-1/2 overflow-hidden bg-sunken border-r border-line px-12 xl:px-20 py-16">
        <div aria-hidden className="absolute inset-0 bg-grid" style={DOT_MASK} />
        <div aria-hidden className="absolute -top-24 -left-24 w-[28rem] h-[28rem] rounded-full bg-signal/10 blur-3xl" />
        <div className="relative">
          <LogoMark className="w-10 h-10 text-ink" />
          <h2 className="font-display font-semibold text-4xl tracking-[-0.035em] leading-[1.1] text-ink mt-10 max-w-md">
            Faça parte da comunidade acadêmica
          </h2>
          <p className="text-muted mt-4 max-w-md">
            Conecte-se com projetos reais, colabore com professores e crie impacto na sociedade através da extensão universitária.
          </p>
        </div>
        <ol className="relative max-w-md border-t border-line">
          {STEPS.map((s) => (
            <li key={s.n} className="flex items-baseline gap-4 py-3 border-b border-line">
              <span className="label-mono text-signal-text">{s.n}</span>
              <p className="text-sm text-muted"><span className="font-medium text-ink">{s.title}</span> — {s.text}</p>
            </li>
          ))}
        </ol>
      </aside>

      <div className="flex-1 flex items-center justify-center px-4 sm:px-6 py-12 bg-paper">
        <div className="w-full max-w-sm">
          <Logo className="mb-8 lg:hidden" />
          {children}
        </div>
      </div>
    </div>
  );
}

export function PasswordField({ label, id, reg, error, autoComplete, placeholder, toggle = true }: {
  label: string; id: string; reg: UseFormRegisterReturn; error?: string; autoComplete: string; placeholder?: string; toggle?: boolean;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-ink">{label}</label>
      <div className="relative">
        <Lock size={15} aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
        <input
          id={id}
          type={show ? "text" : "password"}
          autoComplete={autoComplete}
          placeholder={placeholder}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn(
            "w-full h-11 sm:h-10 rounded border bg-surface text-sm text-ink placeholder:text-faint pl-9 pr-12 transition-all outline-none",
            "border-line-strong hover:border-ink/60 focus:border-signal focus:ring-2 focus:ring-signal/25",
            error && "border-bad focus:border-bad focus:ring-bad/25",
          )}
          {...reg}
        />
        {toggle && (
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            aria-label={show ? "Ocultar senha" : "Mostrar senha"}
            aria-pressed={show}
            className="absolute right-0 top-1/2 -translate-y-1/2 w-11 h-11 sm:h-10 flex items-center justify-center text-muted hover:text-ink"
          >
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}
      </div>
      {error && <p id={`${id}-error`} role="alert" className="text-xs text-bad">{error}</p>}
    </div>
  );
}
