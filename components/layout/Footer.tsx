import Link from "next/link";
import { Logo } from "@/components/layout/Logo";

export function Footer() {
  return (
    <footer className="relative mt-20 border-t border-line overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-2">
          <Logo />
          <p className="label-mono text-muted">Laboratório de Extensão Ativo</p>
        </div>
        <nav aria-label="Rodapé" className="flex flex-wrap gap-x-6 gap-y-1">
          <Link href="/projetos" className="text-sm text-muted hover:text-ink transition-colors min-h-11 sm:min-h-0 inline-flex items-center">Projetos</Link>
          <Link href="/publicacoes" className="text-sm text-muted hover:text-ink transition-colors min-h-11 sm:min-h-0 inline-flex items-center">Publicações</Link>
          <Link href="/ajuda" className="text-sm text-muted hover:text-ink transition-colors min-h-11 sm:min-h-0 inline-flex items-center">Ajuda</Link>
        </nav>
      </div>
      {/* Assinatura editorial: a marca em escala de cartaz, cortada pela borda. */}
      <p aria-hidden="true" className="select-none pointer-events-none font-display font-semibold leading-[0.75] tracking-[-0.06em] text-center text-[28vw] lg:text-[22rem] text-sheen opacity-[0.07] -mb-[0.12em]">
        LEXA
      </p>
    </footer>
  );
}
