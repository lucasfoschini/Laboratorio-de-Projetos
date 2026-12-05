"use client";

import Link from "next/link";
import type { Route } from "next";
import { ArrowRight } from "lucide-react";
import { useAuth } from "@/contexts/auth";
import { Reveal } from "@/components/motion/Reveal";

/**
 * "Como funciona" + "Acesso rápido" numa seção só: cada passo explica e já leva ao destino.
 * Mantém todos os destinos e textos da versão anterior.
 */
export function QuickAccess() {
  const { isAuthenticated } = useAuth();

  const steps: { n: string; label: string; title: string; desc: string; links: { href: Route; text: string }[] }[] = [
    {
      n: "01", label: "Explore", title: "Analise os Projetos",
      desc: "Qualquer usuário pode pesquisar e analisar os projetos publicados na plataforma. Diretamente na seção dos Projetos ou pelas publicações, que são oriundas dos Projetos.",
      links: [{ href: "/projetos", text: "Ver projetos" }],
    },
    {
      n: "02", label: "Participe", title: "Peça para entrar",
      desc: "Encontrou um projeto interessante? Envie uma solicitação ao grupo e aguarde a aprovação.",
      links: isAuthenticated
        ? [{ href: "/dashboard", text: "Gerencie seus projetos e pedidos" }]
        : [{ href: "/auth/register", text: "Crie sua conta e comece agora" }],
    },
    {
      n: "03", label: "Acompanhe", title: "Acompanhe os Projetos",
      desc: "Encontrou um projeto interessante? Clique em 'Acompanhar o Projeto' para receber as atualizações e saber quando forem finalizados.",
      links: [
        { href: "/projetos", text: "Projetos" },
        { href: "/publicacoes", text: "Publicações: produção científica e técnica" },
      ],
    },
  ];

  return (
    <ol className="relative flex flex-col">
      {/* Fio que liga os passos: um axônio com nós. */}
      <span aria-hidden="true" className="absolute left-[7px] top-3 bottom-3 w-px bg-gradient-to-b from-signal/60 via-line-strong/50 to-transparent" />
      {steps.map((s, i) => (
        <Reveal as="li" key={s.n} delay={i * 90} className="relative pl-10 pb-12 last:pb-0 flex flex-col">
          <span aria-hidden="true" className="absolute left-0 top-1.5 w-[15px] h-[15px] rounded-full border border-line-strong bg-paper grid place-items-center">
            <span className={i === 0 ? "w-1.5 h-1.5 rounded-full bg-signal animate-pulse-dot" : "w-1.5 h-1.5 rounded-full bg-muted"} />
          </span>
          <div className="flex items-baseline gap-3 mb-3">
            <span className="font-mono text-xs text-signal-text">{s.n}</span>
            <span className="label-mono text-muted">{s.label}</span>
          </div>
          <h3 className="font-display font-semibold text-2xl md:text-[28px] tracking-[-0.03em] text-ink mb-3">{s.title}</h3>
          <p className="text-muted leading-relaxed mb-5 max-w-xl">{s.desc}</p>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {s.links.map((l) => (
              <Link
                key={l.href + l.text}
                href={l.href}
                className="group inline-flex items-center gap-2 min-h-11 sm:min-h-0 text-sm font-medium text-ink underline underline-offset-[6px] decoration-line-strong decoration-1 hover:decoration-signal transition-colors"
              >
                {l.text}
                <ArrowRight size={14} aria-hidden="true" className="group-hover:translate-x-0.5 transition-transform" />
              </Link>
            ))}
          </div>
        </Reveal>
      ))}
    </ol>
  );
}
