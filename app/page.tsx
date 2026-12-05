import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, FlaskConical } from "lucide-react";
import { Button } from "@/components/ui";
import { ProjectsPreview } from "@/components/sections/ProjectsPreview";
import { HeroBanner } from "@/components/sections/HeroBanner";
import { QuickAccess } from "@/components/sections/QuickAccess";
import { Reveal } from "@/components/motion/Reveal";

export const metadata: Metadata = { title: { absolute: "Lexa" } };

export default function HomePage() {
  return (
    <>
      <HeroBanner />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Como funciona + acesso rápido (seção única) */}
        <section aria-labelledby="como-funciona" className="py-20 md:py-28 grid lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-10 lg:gap-16">
          <Reveal as="header" className="lg:sticky lg:top-28 lg:self-start">
            <p className="label-mono text-muted mb-4">Protocolo</p>
            <h2 id="como-funciona" className="font-display font-semibold text-4xl md:text-5xl leading-[1.02] tracking-[-0.04em] text-sheen">
              Como <span className="font-serif italic font-normal tracking-normal">funciona</span>
            </h2>
          </Reveal>
          <QuickAccess />
        </section>

        <div className="pb-20 md:pb-28"><ProjectsPreview /></div>

        <Reveal as="section" className="pb-20 md:pb-28">
          <div className="spotlight relative overflow-hidden rounded-2xl border border-line bg-surface edge-light p-8 md:p-14 flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div aria-hidden="true" className="absolute -right-24 -top-24 w-[420px] aspect-square rounded-full bg-[radial-gradient(circle,rgb(var(--glow)/0.12),transparent_65%)]" />
            <div className="relative">
              <p className="label-mono text-muted mb-3">Novo experimento</p>
              <p className="font-display font-semibold text-3xl md:text-4xl tracking-[-0.035em] text-sheen">
                Tem um projeto <span className="font-serif italic font-normal tracking-normal">em mente?</span>
              </p>
              <p className="text-muted mt-3 max-w-xl">Publique seu projeto, forme um grupo e compartilhe o progresso com a comunidade.</p>
            </div>
            <Link href="/projetos/novo" className="relative flex-shrink-0">
              <Button size="lg" className="w-full md:w-auto group"><FlaskConical size={16} /> Criar projeto <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" /></Button>
            </Link>
          </div>
        </Reveal>
      </div>
    </>
  );
}
