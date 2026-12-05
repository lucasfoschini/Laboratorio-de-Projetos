"use client";

import Link from "next/link";
import { ArrowRight, FlaskConical } from "lucide-react";
import { useProjects } from "@/lib/hooks/useQueries";
import { ProjectCard } from "@/components/ui/ProjectCard";
import { EmptyState, Skeleton } from "@/components/ui";
import type { Project } from "@/types";
import { Reveal } from "@/components/motion/Reveal";

export function ProjectsPreview() {
  const { data, isLoading, isError, refetch } = useProjects();

  // useProjects usa useInfiniteQuery — achata a primeira página
  const allProjects = data?.pages.flatMap((p) => p.data) ?? [];
  const featured    = allProjects.filter((p: Project) => p.status === "open").slice(0, 3);

  return (
    <section aria-labelledby="preview-title">
      <Reveal className="flex items-end justify-between gap-4 mb-8 pb-6 border-b border-line">
        <div>
          <p className="label-mono text-muted mb-3">Em destaque</p>
          <h2 id="preview-title" className="font-display font-semibold text-3xl md:text-5xl leading-[1.02] tracking-[-0.04em] text-sheen">
            Projetos com <span className="font-serif italic font-normal tracking-normal">vagas abertas</span>
          </h2>
        </div>
        <Link href="/projetos" className="group shrink-0 inline-flex items-center gap-1.5 min-h-11 text-sm font-medium text-muted hover:text-ink transition-colors">
          Ver todos <ArrowRight size={14} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
        </Link>
      </Reveal>

      {isLoading ? (
        <div aria-busy="true" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <span className="sr-only">Carregando projetos…</span>
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-surface border border-line rounded p-5 space-y-3">
              <Skeleton className="h-6 w-28" />
              <Skeleton className="h-6 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-2 w-full mt-4" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <EmptyState
          icon={<FlaskConical size={22} />}
          title="Não foi possível carregar os projetos"
          description="Verifique sua conexão e tente novamente."
          action={<button type="button" onClick={() => refetch()} className="text-sm font-semibold text-ink underline underline-offset-4 decoration-signal decoration-2 min-h-11">Tentar novamente</button>}
        />
      ) : featured.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {featured.map((project: Project, i: number) => (
            <Reveal key={project.id} delay={i * 70} className="min-w-0"><ProjectCard project={project} /></Reveal>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<FlaskConical size={22} />}
          title="Nenhum projeto com vagas abertas no momento"
          description="Veja todos os projetos para acompanhar os que estão em andamento."
        />
      )}
    </section>
  );
}
