"use client";

import { useEffect, useRef, useState } from "react";
import { parseTags, joinTags } from "@/lib/utils";
import { getErrorMessage } from "@/lib/api/errors";
import { useParams, useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Pencil } from "lucide-react";
import Link from "next/link";
import { Button, Input, Textarea, Chip, EmptyState, PageHeader } from "@/components/ui";
import { projectSchema, type ProjectSchema } from "@/lib/schemas";
import { useProject, useUpdateProject } from "@/lib/hooks/useQueries";
import { useAuth } from "@/contexts/auth";
import { AREA_LABELS } from "@/lib/utils";

const AREA_KEYS = [
  "controle_sistemas", "sistemas_mecatronicos", "acionamentos_eletricos",
  "sistemas_inteligentes", "robotica_industrial", "automacao_mecanica",
  "automacao_eletrica", "engenharia_projeto", "manufatura_digital",
  "projeto_computador", "simulacao_computacional",
] as const;

function Section({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <section className="relative pl-6 sm:pl-8">
      <span aria-hidden="true" className="absolute left-0 top-2 bottom-[-1rem] w-px bg-line" />
      <span aria-hidden="true" className="absolute -left-[3px] top-1.5 w-[7px] h-[7px] rounded-full bg-line-strong" />
      <h2 className="label-mono text-muted mb-4"><span className="text-signal-text">{n}</span> · {title}</h2>
      <div className="bg-surface border border-line rounded-lg p-5 sm:p-6">{children}</div>
    </section>
  );
}

export default function EditarProjetoPage() {
  const { id } = useParams<{ id: string }>();
  const { user, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const updateMutation = useUpdateProject();
  const [apiError, setApiError]           = useState("");
  const [selectedAreas, setSelectedAreas] = useState<string[]>([]);
  const errorRef = useRef<HTMLDivElement>(null);

  const { data: project, isLoading: projectLoading } = useProject(id);

  const { register, handleSubmit, reset, setValue, formState: { errors, isSubmitting } } = useForm<ProjectSchema>({
    resolver: zodResolver(projectSchema),
  });

  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.push("/auth/login");
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    if (apiError) errorRef.current?.focus();
  }, [apiError]);

  useEffect(() => {
    if (!project) return;
    const statusMap: Record<string, NonNullable<ProjectSchema["status"]>> = {
      open:        "ABERTO",
      in_progress: "EM_ANDAMENTO",
      completed:   "FINALIZADO",
    };
    const projectAreas = project.areas?.length
      ? project.areas.map((a: string) => a.toLowerCase())
      : project.area ? [project.area] : [];
    setSelectedAreas(projectAreas);
    reset({
      title:               project.title,
      description:         project.description,
      area:                projectAreas[0] ?? "",
      vacancies:           project.vacancies,
      startDate:           project.startDate           ? new Date(project.startDate).toISOString().slice(0, 10)           : "",
      endDate:             project.endDate             ? new Date(project.endDate).toISOString().slice(0, 10)             : "",
      applicationDeadline: project.applicationDeadline ? new Date(project.applicationDeadline).toISOString().slice(0, 10) : "",
      tempo:               project.tempo        ?? "",
      custo:               project.custo        ?? 0,
      escopo:              project.escopo       ?? "",
      contactEmail:        project.contactEmail ?? "",
      contactInfo:         project.contactInfo  ?? "",
      tags:                joinTags(project.tags ?? []),
      status:              statusMap[project.status] ?? "ABERTO",
    });
  }, [project, reset]);

  const toggleArea = (area: string) => {
    setSelectedAreas((prev) => {
      const next = prev.includes(area) ? prev.filter((a) => a !== area) : [...prev, area];
      setValue("area", next[0] || "", { shouldValidate: true });
      return next;
    });
  };

  const onSubmit = async (data: ProjectSchema) => {
    try {
      setApiError("");
      if (selectedAreas.length === 0) { setApiError("Selecione pelo menos uma área temática."); return; }
      const minVac = project?.enrolled ?? 1;
      if (Number(data.vacancies) < minVac) {
        setApiError(`O projeto já possui ${minVac} membro${minVac !== 1 ? "s" : ""}. Não é possível definir menos vagas.`);
        return;
      }
      await updateMutation.mutateAsync({
        id,
        data: {
          title:               data.title,
          description:         data.description,
          area:                selectedAreas[0].toUpperCase(),
          status:              data.status === "FINALIZADO" ? "FINALIZADO" : undefined,
          areas:               selectedAreas.map((a) => a.toUpperCase()),
          vacancies:           Number(data.vacancies),
          startDate:           data.startDate           ? new Date(data.startDate).toISOString()           : undefined,
          endDate:             data.endDate             ? new Date(data.endDate).toISOString()             : undefined,
          applicationDeadline: data.applicationDeadline ? new Date(data.applicationDeadline).toISOString() : undefined,
          tempo:               data.tempo ?? "A definir",
          custo:               Number(data.custo ?? 0),
          escopo:              data.escopo ?? data.description,
          contactEmail:        data.contactEmail || undefined,
          contactInfo:         data.contactInfo  || undefined,
          tags:                parseTags(data.tags),
        },
      });
      router.push(`/projetos/${id}`);
    } catch (err: any) {
      setApiError(getErrorMessage(err, "Erro ao atualizar projeto."));
    }
  };

  if (isLoading || projectLoading) return null;
  if (!project) return (
    <div className="max-w-[720px] mx-auto px-4 sm:px-6 py-12">
      <EmptyState icon={<Pencil size={24} />} title="Projeto não encontrado" />
    </div>
  );
  if (project.ownerId !== user?.id) {
    return (
      <div className="max-w-[720px] mx-auto px-4 sm:px-6 py-12">
        <EmptyState
          icon={<Pencil size={24} />}
          title="Você não tem permissão para editar este projeto."
          action={<Link href={`/projetos/${id}`}><Button variant="secondary">Voltar ao projeto</Button></Link>}
        />
      </div>
    );
  }

  return (
    <div className="max-w-[720px] mx-auto px-4 sm:px-6 py-10 md:py-16">
      <Link href={`/projetos/${id}`} className="inline-flex items-center gap-1.5 min-h-11 text-sm text-muted hover:text-ink mb-2 transition-colors">
        <ArrowLeft size={14} /> Voltar ao projeto
      </Link>

      <PageHeader label="Projetos" title="Editar Projeto" description="Atualize as informações do seu projeto" />

      {apiError && (
        <div ref={errorRef} tabIndex={-1} role="alert" className="mb-4 p-3 rounded bg-bad-soft border border-bad/30 text-bad text-sm outline-none">{apiError}</div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-8">

        {/* ── Básico ── */}
        <Section n="01" title="Identificação">
          <div className="flex flex-col gap-4">
            <Input label="Título do projeto *" placeholder="Ex: Dispositivo de Soldagem de Braço de Suspensão" error={errors.title?.message} {...register("title")} />
            <Textarea label="Descrição *" rows={4} placeholder="Descreva o objetivo, metodologia e impacto esperado..." error={errors.description?.message} {...register("description")} />
            <fieldset className="flex flex-col gap-1.5">
              <legend className="text-sm font-medium text-ink mb-1.5">Áreas temáticas *</legend>
              <input type="hidden" {...register("area")} />
              <div className="flex flex-wrap gap-2">
                {AREA_KEYS.map((a) => (
                  <Chip key={a} active={selectedAreas.includes(a)} onClick={() => toggleArea(a)}>
                    {AREA_LABELS[a]}
                  </Chip>
                ))}
              </div>
              {selectedAreas.length > 0 && (
                <p className="text-xs text-muted mt-1">{selectedAreas.length} área{selectedAreas.length !== 1 ? "s" : ""} selecionada{selectedAreas.length !== 1 ? "s" : ""}</p>
              )}
              {selectedAreas.length === 0 && <p role="alert" className="text-xs text-bad">Selecione pelo menos uma área</p>}
            </fieldset>
            <Input label="Tags (separadas por ponto)" placeholder="Ex: soldagem. mecatrônica. automação" {...register("tags")} />
          </div>
        </Section>

        {/* ── Vagas ── */}
        <Section n="02" title="Vagas e prazos">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <Input label="Vagas disponíveis *" type="number" min={project.enrolled ?? 1} max={100} error={errors.vacancies?.message} {...register("vacancies")} />
              {project.enrolled > 0 && (
                <p className="text-xs text-muted mt-1">
                  Mínimo de <span className="font-semibold text-ink">{project.enrolled}</span> vaga{project.enrolled !== 1 ? "s" : ""} (membros atuais)
                </p>
              )}
            </div>
            <Input label="Data de início" type="date" {...register("startDate")} />
            <Input label="Prazo de inscrição" type="date" {...register("applicationDeadline")} />
          </div>
        </Section>

        {/* ── Detalhes técnicos ── */}
        <Section n="03" title="Detalhes técnicos">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Duração estimada" placeholder="Ex: 6 meses, 1 ano" error={errors.tempo?.message} {...register("tempo")} />
            <Input label="Custo previsto (R$)" type="number" min={0} placeholder="0" {...register("custo")} />
          </div>
          <div className="mt-4">
            <Textarea label="Escopo detalhado" rows={3} placeholder="Descreva o escopo técnico e as entregas esperadas..." {...register("escopo")} />
          </div>
        </Section>

        {/* ── Contato ── */}
        <Section n="04" title="Contato">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="E-mail de contato público" type="email" placeholder="contato@projeto.com" error={errors.contactEmail?.message} {...register("contactEmail")} />
            <Input label="Informações adicionais" placeholder="Ex: LinkedIn, WhatsApp do grupo, Discord..." {...register("contactInfo")} />
          </div>
        </Section>

        {/* ── Actions ── */}
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2">
          <Link href={`/projetos/${id}`} className="contents">
            <Button type="button" variant="secondary" size="lg">Cancelar</Button>
          </Link>
          <Button type="submit" size="lg" loading={isSubmitting}>
            {isSubmitting ? "Salvando..." : "Salvar alterações"}
          </Button>
        </div>
      </form>
    </div>
  );
}
