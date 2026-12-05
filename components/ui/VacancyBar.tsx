import { cn } from "@/lib/utils";

/**
 * Barra de vagas: trilho fino com preenchimento aceso (fósforo; aviso/erro quando quase cheio/lotado).
 * Sempre acompanhada de texto; a cor nunca é a única informação.
 */
export function VacancyBar({ enrolled, vacancies, closed = false, className }: {
  enrolled: number;
  vacancies: number;
  /** Inscrições encerradas: a barra fica neutra. */
  closed?: boolean;
  className?: string;
}) {
  if (vacancies <= 0) {
    return <p className={cn("label-mono text-muted", className)}>Vagas: sem limite</p>;
  }
  const open = Math.max(0, vacancies - enrolled);
  const pct = Math.min(100, Math.round((enrolled / vacancies) * 100));
  const full = open === 0;
  const low = !full && open / vacancies <= 0.2;
  const fill = closed ? "bg-faint" : full ? "bg-bad" : low ? "bg-warn" : "bg-signal shadow-[0_0_12px_rgb(var(--glow)/0.55)]";
  const status = full ? "Lotado" : closed ? "Inscrições encerradas" : `${open} vaga${open !== 1 ? "s" : ""} aberta${open !== 1 ? "s" : ""}`;

  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-2 mb-1.5">
        <span className="label-mono text-muted">{enrolled} de {vacancies} ocupadas</span>
        <span className={cn("text-xs font-semibold", full ? "text-bad" : closed ? "text-muted" : "text-ok")}>{status}</span>
      </div>
      <div
        role="progressbar"
        aria-label="Vagas ocupadas"
        aria-valuemin={0}
        aria-valuemax={vacancies}
        aria-valuenow={Math.min(enrolled, vacancies)}
        className="relative h-1 rounded-full bg-ink/10"
      >
        <div className={cn("h-full rounded-full transition-[width] duration-500 ease-out", fill)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
