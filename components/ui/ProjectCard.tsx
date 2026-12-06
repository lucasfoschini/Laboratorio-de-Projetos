"use client";

import { useCallback } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Cpu, Zap, Bot, Settings, Wrench, Cog, CircuitBoard, Factory, Monitor, FlaskConical } from "lucide-react";
import { Badge, AreaTag, Tag, UserImg } from "@/components/ui";
import { VacancyBar } from "@/components/ui/VacancyBar";
import { STATUS_LABELS } from "@/lib/utils";
import { projectsApi } from "@/lib/api/axios";
import { adaptProject } from "@/lib/adapters";
import type { Project } from "@/types";

const STATUS_VARIANT: Record<string, "success" | "warning" | "neutral" | "brand"> = {
  open:        "success",
  in_progress: "brand",
  closed:      "neutral",
  completed:   "neutral",
};

const AREA_ICON: Record<string, React.ElementType> = {
  controle_sistemas:       Settings,
  sistemas_mecatronicos:   CircuitBoard,
  acionamentos_eletricos:  Zap,
  sistemas_inteligentes:   Bot,
  robotica_industrial:     Cog,
  automacao_mecanica:      Wrench,
  automacao_eletrica:      Cpu,
  engenharia_projeto:      FlaskConical,
  manufatura_digital:      Factory,
  projeto_computador:      Monitor,
  simulacao_computacional: Monitor,
};

interface ProjectCardProps {
  project: Project;
  variant?: "default" | "compact";
}

export function ProjectCard({ project, variant = "default" }: ProjectCardProps) {
  const queryClient = useQueryClient();
  const Icon = AREA_ICON[project.area] ?? Cpu;
  const enrolled     = project.enrolled  ?? 0;
  const vacancies    = project.vacancies ?? 0;
  const openSlots    = Math.max(0, vacancies - enrolled);
  const isFull       = openSlots === 0;
  const occupancyPct = vacancies > 0 ? Math.min(100, Math.round((enrolled / vacancies) * 100)) : 100;
  const isDeadlinePassed = (project as any).applicationDeadline
    ? new Date() > new Date((project as any).applicationDeadline)
    : false;

  const creator = (project as any).owner ?? (project as any).professor;

  const handleMouseEnter = useCallback(() => {
    queryClient.prefetchQuery({
      queryKey: ["project", project.id],
      queryFn: async () => {
        const { data } = await projectsApi.byId(project.id);
        return adaptProject(data);
      },
      staleTime: 1000 * 60 * 2,
    });
  }, [queryClient, project.id]);

  const areas: string[] = (project as any).areas?.length
    ? (project as any).areas.map((a: string) => a.toLowerCase())
    : [project.area];
  const shownStatus = isDeadlinePassed && project.status === "open" ? "in_progress" : project.status;

  if (variant === "compact") {
    return (
      <Link
        href={`/projetos/${project.id}`}
        className="group flex items-center gap-3 p-3 rounded border border-transparent hover:border-line hover:bg-surface transition-colors"
      >
        <div className="w-9 h-9 rounded bg-sunken text-ink flex items-center justify-center flex-shrink-0">
          <Icon size={16} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-ink truncate group-hover:underline underline-offset-4 decoration-signal">
            {project.title}
          </p>
          <p className="text-xs text-muted mt-0.5">{creator?.name}</p>
        </div>
        <Badge variant={STATUS_VARIANT[project.status]}>{STATUS_LABELS[project.status]}</Badge>
      </Link>
    );
  }

  const tags = project.tags ?? [];
  const creatorName = creator?.name?.replace(/^(?:Prof(?:essora|essor|ª|a)?\.?\s+)?(?:Dr(?:a|ª)?\.?\s+)?/i, "") ?? ""; // tira só o título no início ("Prof. Dr. João" -> "João")

  return (
    <Link href={`/projetos/${project.id}`} className="group block h-full min-w-0 rounded-lg focus-visible:outline-offset-4">
      <article className="spotlight h-full flex flex-col bg-surface border border-line rounded-lg p-5 transition-[border-color,transform] duration-300 ease-out group-hover:border-line-strong/70 group-hover:-translate-y-0.5 motion-reduce:group-hover:translate-y-0">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex flex-wrap gap-1.5 min-w-0">
            {areas.slice(0, 2).map((a) => <AreaTag key={a} area={a} />)}
            {areas.length > 2 && <Tag>+{areas.length - 2}</Tag>}
          </div>
          <Badge variant={STATUS_VARIANT[shownStatus]} className="shrink-0">{STATUS_LABELS[shownStatus]}</Badge>
        </div>

        <h3 className="font-display font-semibold text-ink text-lg leading-snug tracking-[-0.02em] mb-2 line-clamp-2 break-words">
          {project.title}
        </h3>

        <p className="text-sm text-muted leading-relaxed line-clamp-2 mb-4">
          {project.description}
        </p>

        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-4">
            {tags.slice(0, 3).map((tag) => <Tag key={tag}>#{tag}</Tag>)}
            {tags.length > 3 && <Tag>+{tags.length - 3}</Tag>}
          </div>
        )}

        <div className="mt-auto">
          {(project.status === "open" || project.status === "in_progress") && (
            <VacancyBar enrolled={enrolled} vacancies={vacancies} closed={isDeadlinePassed && !isFull} className="mb-4" />
          )}

          <div className="flex items-center justify-between gap-3 pt-3 border-t border-line">
            {creator ? (
              <div className="flex items-center gap-2 min-w-0">
                <UserImg
                  src={creator.avatar}
                  alt=""
                  size={28}
                  className="w-7 h-7 rounded object-cover ring-1 ring-line flex-shrink-0"
                  fallback={
                    <div aria-hidden="true" className="w-7 h-7 rounded bg-sunken ring-1 ring-line flex items-center justify-center flex-shrink-0 font-display text-[10px] font-semibold text-ink">
                      {creator.name?.split(" ").slice(0, 2).map((n: string) => n[0]).join("").toUpperCase()}
                    </div>
                  }
                />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-ink truncate">{creatorName}</p>
                  {creator.department && <p className="label-mono text-muted truncate">{creator.department}</p>}
                </div>
              </div>
            ) : (
              <span className="text-xs text-muted">—</span>
            )}
            <ArrowRight size={16} aria-hidden="true" className="text-muted group-hover:text-ink group-hover:translate-x-0.5 transition shrink-0" />
          </div>
        </div>
      </article>
    </Link>
  );
}
