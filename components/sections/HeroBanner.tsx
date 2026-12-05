"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { Faster_One } from "next/font/google";
import { ArrowRight, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui";
import { useAuth } from "@/contexts/auth";

const fasterOne = Faster_One({ subsets: ["latin"], weight: "400" });
// Canvas só no cliente e fora do caminho crítico do texto (LCP é o título).
const BrainGraph = dynamic(() => import("./BrainGraph").then((m) => m.BrainGraph), { ssr: false });

export function HeroBanner() {
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <section aria-labelledby="hero-title" className="relative isolate overflow-hidden border-b border-line">
      {/* Ambiente: matriz de pontos que some nas bordas + luz fósforo atrás do cérebro. */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-grid [mask-image:radial-gradient(ellipse_70%_60%_at_70%_45%,black,transparent)]" />
      <div aria-hidden="true" className="absolute -z-10 right-[-10%] top-[10%] w-[70vw] max-w-[900px] aspect-square rounded-full bg-[radial-gradient(circle,rgb(var(--glow)/0.10),transparent_62%)]" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-[1.05fr_1fr] items-center gap-4 lg:gap-0 pt-12 sm:pt-16 lg:pt-0 lg:min-h-[680px]">
        <div className="relative z-10 min-w-0 lg:py-24">
          <p className="rise label-mono text-muted flex items-center gap-2 mb-8">
            <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-signal animate-pulse-dot" />
            Plataforma de projetos de extensão
          </p>

          {/* Frase e fonte fixas por decisão do Lucas. */}
          <h1
            id="hero-title"
            style={{ "--d": "80ms" } as React.CSSProperties}
            className={`rise ${fasterOne.className} text-sheen text-[1.9rem] min-[420px]:text-[2.3rem] sm:text-[3.2rem] lg:text-[2.9rem] xl:text-[3.5rem] leading-[1.08] whitespace-nowrap tracking-normal mb-8`}
          >
            Laboratório de<br />Extensão Ativo
          </h1>

          <p style={{ "--d": "160ms" } as React.CSSProperties} className="rise text-muted text-base sm:text-lg leading-relaxed mb-10 max-w-md">
            Conecte pessoas, crie projetos com impacto real e acompanhe o progresso de iniciativas que transformam a sociedade.
          </p>

          {!isLoading && (
            <div style={{ "--d": "240ms" } as React.CSSProperties} className="rise flex flex-col sm:flex-row gap-3">
              <Link href="/projetos">
                <Button size="lg" className="w-full sm:w-auto group">
                  Explorar Projetos <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
                </Button>
              </Link>
              {isAuthenticated ? (
                <Link href="/dashboard">
                  <Button size="lg" variant="secondary" className="w-full sm:w-auto">
                    <LayoutDashboard size={16} /> Meu Dashboard
                  </Button>
                </Link>
              ) : (
                <Link href="/auth/register">
                  <Button size="lg" variant="secondary" className="w-full sm:w-auto">
                    Criar conta gratuita
                  </Button>
                </Link>
              )}
            </div>
          )}
        </div>

        <div style={{ "--d": "200ms" } as React.CSSProperties} className="rise relative h-[360px] sm:h-[460px] lg:h-[680px] lg:-mr-16 xl:-mr-28">
          <BrainGraph className="absolute inset-0 w-full h-full" />
          <p aria-hidden="true" className="absolute bottom-6 left-1/2 -translate-x-1/2 label-mono text-faint hidden sm:block whitespace-nowrap">
            Rede de ideias · arraste para girar
          </p>
        </div>
      </div>
    </section>
  );
}
