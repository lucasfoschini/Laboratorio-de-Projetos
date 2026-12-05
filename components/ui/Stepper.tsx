"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface StepItem { id: string; label: string }

/**
 * Trilha de etapas de um formulário em passos (linguagem "sinapse": nós ligados por um fio que acende).
 * - Etapas concluídas: nó com check, clicáveis para voltar (se `onStepClick`).
 * - Etapa atual: nó fósforo com pulso; `aria-current="step"`.
 * - Etapas futuras: não clicáveis (avançar só pelo botão, que valida).
 * No celular mostra "Etapa X de N" + barra; no desktop, a trilha completa.
 */
export function Stepper({ steps, current, onStepClick, className }: {
  steps: StepItem[];
  current: number;
  onStepClick?: (index: number) => void;
  className?: string;
}) {
  const pct = steps.length > 1 ? (current / (steps.length - 1)) * 100 : 100;
  const half = `calc(100% / ${steps.length * 2})`;

  return (
    <nav aria-label="Etapas do formulário" className={cn("mb-8", className)}>
      {/* Celular */}
      <div className="sm:hidden">
        <p className="label-mono text-muted mb-2">
          Etapa <span className="text-ink">{current + 1}</span> de {steps.length} · <span className="text-ink">{steps[current]?.label}</span>
        </p>
        <div className="h-1 rounded-full bg-ink/10 overflow-hidden">
          <div className="h-full rounded-full bg-signal transition-[width] duration-500 ease-out" style={{ width: `${((current + 1) / steps.length) * 100}%` }} />
        </div>
      </div>

      {/* Desktop */}
      <ol className="hidden sm:grid relative" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
        {/* Fio do centro do primeiro nó ao centro do último; a parte acesa cresce com o progresso. */}
        <span aria-hidden="true" className="absolute top-4 h-px bg-line" style={{ left: half, right: half }} />
        <span
          aria-hidden="true"
          className="absolute top-4 h-px bg-signal shadow-[0_0_8px_rgb(var(--glow)/0.6)] transition-[width] duration-500 ease-out"
          style={{ left: half, width: `calc((100% - ${100 / steps.length}%) * ${pct / 100})` }}
        />
        {steps.map((s, i) => {
          const done = i < current;
          const active = i === current;
          const clickable = done && !!onStepClick;
          const node = (
            <>
              <span
                className={cn(
                  "relative z-10 grid place-items-center w-8 h-8 rounded-full border font-mono text-xs transition-colors duration-300",
                  done && "bg-signal border-signal text-on-signal",
                  active && "bg-paper border-signal text-signal-text animate-pulse-dot",
                  !done && !active && "bg-paper border-line-strong/70 text-muted",
                )}
              >
                {done ? <Check size={14} strokeWidth={2.5} aria-hidden="true" /> : String(i + 1).padStart(2, "0")}
              </span>
              <span className={cn("mt-2 px-1 text-xs font-medium text-center leading-tight transition-colors", active ? "text-ink" : "text-muted")}>
                {s.label}
              </span>
            </>
          );
          return (
            <li key={s.id} className="flex flex-col items-center min-w-0" aria-current={active ? "step" : undefined}>
              {clickable ? (
                <button
                  type="button"
                  onClick={() => onStepClick!(i)}
                  className="flex flex-col items-center rounded-lg hover:[&>span:last-child]:text-ink"
                  aria-label={`Voltar para a etapa ${i + 1}: ${s.label}`}
                >
                  {node}
                </button>
              ) : (
                <div className="flex flex-col items-center">{node}</div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Rodapé padrão do formulário em etapas: Voltar / Avançar, e no fim a ação de envio do próprio formulário. */
export function StepperNav({ current, total, onBack, onNext, submit, nextLabel = "Avançar", cancel }: {
  current: number;
  total: number;
  onBack: () => void;
  onNext: () => void;
  /** Botão de envio (type="submit") mostrado na última etapa. */
  submit: React.ReactNode;
  nextLabel?: string;
  /** Ação de cancelar mostrada na primeira etapa no lugar de Voltar. */
  cancel?: React.ReactNode;
}) {
  const last = current === total - 1;
  return (
    <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-6 border-t border-line">
      <div className="flex gap-3">
        {current > 0 ? (
          <button type="button" onClick={onBack} className="inline-flex items-center justify-center h-11 sm:h-10 px-4 rounded text-sm font-medium text-muted hover:text-ink hover:bg-ink/[0.06] transition-colors w-full sm:w-auto">
            ← Voltar
          </button>
        ) : cancel}
      </div>
      <div className="flex items-center gap-3">
        <span className="hidden sm:inline label-mono text-muted">{current + 1}/{total}</span>
        {last ? submit : (
          <button type="button" onClick={onNext} className="group inline-flex items-center justify-center gap-2 h-11 sm:h-10 px-5 rounded bg-signal text-on-signal text-sm font-medium shadow-[inset_0_1px_0_rgb(255_255_255/.35)] hover:shadow-glow hover:brightness-105 transition-[box-shadow,filter] duration-200 w-full sm:w-auto">
            {nextLabel} <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span>
          </button>
        )}
      </div>
    </div>
  );
}
