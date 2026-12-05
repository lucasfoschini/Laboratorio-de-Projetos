import { cn } from "@/lib/utils";

/**
 * Monograma "Sinapse": três nós ligados formam um "L"; do vértice sai uma ligação
 * para um quarto nó aceso (fósforo), a ideia que nasce da rede. Mesma linguagem do grafo do hero.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={cn("w-7 h-7", className)}>
      <path d="M8 6.5V25h17.5" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M8 25 23 10" className="stroke-signal-text" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="0.5 3.5" />
      <circle cx="8" cy="6.5" r="2.75" fill="currentColor" />
      <circle cx="8" cy="25" r="2.75" fill="currentColor" />
      <circle cx="25.5" cy="25" r="2.75" fill="currentColor" />
      <circle cx="23.5" cy="9.5" r="6" className="fill-signal" opacity="0.18" />
      <circle cx="23.5" cy="9.5" r="3.25" className="fill-signal" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 text-ink", className)}>
      <LogoMark />
      <span className="font-display font-semibold text-[15px] tracking-[0.22em] leading-none">LEXA</span>
    </span>
  );
}
