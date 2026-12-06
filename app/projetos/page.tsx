"use client";

import { useState, useMemo, useEffect } from "react";
import { Search, SlidersHorizontal, FlaskConical, Loader2 } from "lucide-react";
import { useDebounce } from "@/lib/hooks/useDebounce";
import { Input, Button, EmptyState, Skeleton, Chip, PageHeader } from "@/components/ui";
import { ProjectCard } from "@/components/ui/ProjectCard";
import { Reveal } from "@/components/motion/Reveal";
import { AREA_LABELS } from "@/lib/utils";
import { useProjects } from "@/lib/hooks/useQueries";
import type { ProjectArea, ProjectStatus } from "@/types";

const STATUS_OPTIONS: { value: ProjectStatus | "all"; label: string }[] = [
  { value: "all",         label: "Todos"         },
  { value: "open",        label: "Vagas abertas" },
  { value: "in_progress", label: "Em andamento"  },
  { value: "completed",   label: "Concluídos"    },
];

const AREA_OPTIONS = [
  { value: "all", label: "Todas as áreas" },
  ...Object.entries(AREA_LABELS).map(([value, label]) => ({ value, label })),
];

const SORT_OPTIONS = [
  { value: "newest",    label: "Mais recentes" },
  { value: "vacancies", label: "Mais vagas"    },
  { value: "alpha",     label: "A–Z"           },
];

export default function ProjetosPage() {
  const [search,      setSearch]      = useState("");
  const debouncedSearch               = useDebounce(search, 400);
  const [status,      setStatus]      = useState<ProjectStatus | "all">("all");
  const [area,        setArea]        = useState<ProjectArea | "all">("all");
  const [sort,        setSort]        = useState("newest");
  const [showFilters, setShowFilters] = useState(false);

  // Parâmetros passados para a API (status filtra no banco)
  const apiParams = useMemo(() => {
    const p: Record<string, string | number> = {};
    if (status !== "all") p.status = status;
    return p;
  }, [status]);

  const {
    data,
    isLoading,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useProjects(apiParams);

  // A API não filtra por texto/área: com filtro ativo, carrega as páginas restantes sozinho (para quando hasNextPage acabar).
  const clientFiltering = !!debouncedSearch.trim() || area !== "all";
  useEffect(() => {
    if (clientFiltering && hasNextPage && !isFetchingNextPage && !isError) fetchNextPage();
  }, [clientFiltering, hasNextPage, isFetchingNextPage, isError, fetchNextPage]);

  // Achata todas as páginas carregadas
  const allProjects = useMemo(
    () => data?.pages.flatMap((p) => p.data) ?? [],
    [data],
  );

  // Total e contagem de abertos vêm do backend (primeira página)
  const total     = data?.pages[0]?.total ?? 0;

  // Filtro + ordenação client-side (busca por texto e área, status já vem filtrado do backend)
  const filtered = useMemo(() => {
    let result = [...allProjects];

    if (debouncedSearch.trim()) {
      const q = debouncedSearch.toLowerCase();
      result = result.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.tags?.some((t: string) => t.toLowerCase().includes(q)),
      );
    }

    if (area !== "all") result = result.filter((p) => {
      const areas = (p as any).areas?.map((a: string) => a.toLowerCase()) ?? [];
      return p.area === area || areas.includes(area);
    });

    if (sort === "newest")    result.sort((a, b) => b.createdAt?.localeCompare(a.createdAt ?? "") ?? 0);
    if (sort === "vacancies") result.sort((a, b) => (b.vacancies ?? 0) - (a.vacancies ?? 0));
    if (sort === "alpha")     result.sort((a, b) => a.title.localeCompare(b.title));

    return result;
  }, [allProjects, debouncedSearch, area, sort]);

  // Quando o filtro é "open", o total já vem do backend com a contagem correta
  const openCount = status === "open" ? total : allProjects.filter((p) => p.status === "open").length;
  const hasActiveFilters = search || status !== "all" || area !== "all" || sort !== "newest";
  const clearFilters = () => { setSearch(""); setStatus("all"); setArea("all"); setSort("newest"); };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16">

      <PageHeader
        label="Projetos"
        title="Projetos de Extensão"
        description={
          isLoading
            ? "Carregando..."
            : status === "all"
              ? `${openCount} projeto${openCount !== 1 ? "s" : ""} com vagas abertas neste semestre`
              : status === "open"
                ? `${total} projeto${total !== 1 ? "s" : ""} com vagas abertas`
                : status === "in_progress"
                  ? `${total} projeto${total !== 1 ? "s" : ""} em andamento`
                  : `${total} projeto${total !== 1 ? "s" : ""} concluído${total !== 1 ? "s" : ""}`
        }
      />

      {/* ── Filtros ── */}
      <div className="mb-4">
        <div className="flex gap-2">
          <div className="flex-1 min-w-0">
            <Input
              aria-label="Buscar projetos"
              placeholder="Buscar por título, área ou tag..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leftIcon={<Search size={15} />}
            />
          </div>
          <Button
            variant="secondary"
            onClick={() => setShowFilters(!showFilters)}
            aria-expanded={showFilters}
            aria-label="Filtros"
            className="flex-shrink-0 rounded-full"
          >
            <SlidersHorizontal size={14} />
            <span className="hidden sm:inline">Filtros</span>
          </Button>
        </div>

        {/* Status: linha rolável no mobile */}
        <div className="flex gap-1.5 mt-3 overflow-x-auto pb-1 scrollbar-none" role="group" aria-label="Filtrar por status">
          {STATUS_OPTIONS.map((opt) => (
            <Chip
              key={opt.value}
              active={status === opt.value}
              onClick={() => setStatus(opt.value as ProjectStatus | "all")}
              className="flex-shrink-0"
            >
              {opt.label}
            </Chip>
          ))}
        </div>

        {/* Painel avançado */}
        {showFilters && (
          <div className="mt-3 p-4 bg-ink/[0.03] border border-line rounded-lg space-y-4 animate-fade-in">
            <div>
              <p className="label-mono text-muted mb-2">Área temática</p>
              <div className="flex flex-wrap gap-1.5">
                {AREA_OPTIONS.map((opt) => (
                  <Chip
                    key={opt.value}
                    active={area === opt.value}
                    onClick={() => setArea(opt.value as ProjectArea | "all")}
                  >
                    {opt.label}
                  </Chip>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
              <div>
                <p className="label-mono text-muted mb-2">Ordenar</p>
                <div className="flex gap-1.5 flex-wrap">
                  {SORT_OPTIONS.map((opt) => (
                    <Chip key={opt.value} active={sort === opt.value} onClick={() => setSort(opt.value)}>
                      {opt.label}
                    </Chip>
                  ))}
                </div>
              </div>

              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className="min-h-11 sm:min-h-0 text-sm text-ink underline decoration-signal decoration-2 underline-offset-4 self-start sm:self-auto"
                >
                  Limpar filtros
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── Contagem ── */}
      <p aria-live="polite" className="label-mono text-muted mb-4 pt-4 border-t border-line tabular-nums">
        {debouncedSearch || status !== "all" || area !== "all" ? (
          <>
            <span className="text-ink font-semibold">{filtered.length}</span>
            {" "}de {allProjects.length} carregados{hasNextPage && clientFiltering ? <> &middot; <Loader2 size={12} className="inline animate-spin" aria-hidden="true" /> buscando mais…</> : null}
          </>
        ) : (
          <>
            <span className="text-ink font-semibold">{total}</span>
            {" "}projeto{total !== 1 ? "s" : ""} encontrado{total !== 1 ? "s" : ""}
          </>
        )}
      </p>

      {/* ── Grid ── */}
      {isLoading ? (
        <div aria-busy="true" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <span className="sr-only">Carregando…</span>
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="bg-surface border border-line rounded-lg p-4 sm:p-5 space-y-3">
              <Skeleton className="h-5 w-20" />
              <Skeleton className="h-6 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-1.5 w-full mt-4" />
              <div className="flex items-center gap-2 pt-3 border-t border-line">
                <Skeleton className="h-6 w-6" />
                <Skeleton className="h-4 w-32" />
              </div>
            </div>
          ))}
        </div>
      ) : isError ? (
        <EmptyState
          icon={<FlaskConical size={24} />}
          title="Erro ao carregar projetos"
          description="Verifique sua conexão e tente novamente."
          action={<Button variant="secondary" size="sm" onClick={() => refetch()}>Tentar novamente</Button>}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<FlaskConical size={24} />}
          title="Nenhum projeto encontrado"
          description="Tente ajustar os filtros ou termos de busca."
          action={
            <Button variant="secondary" size="sm" onClick={clearFilters}>
              Limpar filtros
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
            {filtered.map((project, i) =>
              i < 6 ? (
                <Reveal key={project.id} delay={i * 60}>
                  <ProjectCard project={project} />
                </Reveal>
              ) : (
                <ProjectCard key={project.id} project={project} />
              ),
            )}
          </div>

          {/* Botão carregar mais — só aparece se não houver filtro ativo */}
          {hasNextPage && !debouncedSearch && status === "all" && area === "all" && (
            <div className="flex justify-center mt-8">
              <Button
                variant="secondary"
                onClick={() => fetchNextPage()}
                loading={isFetchingNextPage}
                className="min-w-40"
              >
                {isFetchingNextPage ? (
                  <><Loader2 size={14} className="animate-spin" /> Carregando...</>
                ) : (
                  "Carregar mais"
                )}
              </Button>
            </div>
          )}

          {/* Indicador de fim */}
          {!hasNextPage && allProjects.length > 12 && (
            <p className="text-center label-mono text-muted mt-8">
              Todos os {total} projetos foram carregados
            </p>
          )}
        </>
      )}
    </div>
  );
}
