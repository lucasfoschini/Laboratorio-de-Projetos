"use client";

import { useEffect, useRef, useState } from "react";
import { parseTags, joinTags } from "@/lib/utils";
import { getErrorMessage, getFieldErrors } from "@/lib/api/errors";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Search, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { Button, Input, Textarea, Chip, Avatar, PageHeader } from "@/components/ui";
import { Stepper, StepperNav, type StepItem } from "@/components/ui/Stepper";
import { projectCreateSchema, type ProjectSchema } from "@/lib/schemas";
import { useCreateProject } from "@/lib/hooks/useQueries";
import { useAuth } from "@/contexts/auth";
import { AREA_LABELS } from "@/lib/utils";
import { usersApi, aiApi } from "@/lib/api/axios";

const AREA_KEYS = [
  "controle_sistemas", "sistemas_mecatronicos", "acionamentos_eletricos",
  "sistemas_inteligentes", "robotica_industrial", "automacao_mecanica",
  "automacao_eletrica", "engenharia_projeto", "manufatura_digital",
  "projeto_computador", "simulacao_computacional",
] as const;

const STEPS: StepItem[] = [
  { id: "identificacao", label: "Identificação" },
  { id: "vagas", label: "Vagas e prazos" },
  { id: "detalhes", label: "Detalhes técnicos" },
  { id: "contato", label: "Contato" },
  { id: "membros", label: "Membros do grupo" },
];

// Campos validados por etapa (ordem visual, usada para foco no primeiro erro).
const STEP_FIELDS: (keyof ProjectSchema)[][] = [
  ["title", "description", "area"],
  ["vacancies", "startDate", "applicationDeadline"],
  ["tempo", "custo", "escopo"],
  ["contactEmail", "contactInfo"],
  [],
];

// Todas as etapas ficam montadas (react-hook-form mantém registros); só a ativa aparece.
function StepPanel({ index, active, title, description, children }: { index: number; active: boolean; title: string; description?: string; children: React.ReactNode }) {
  return (
    <section hidden={!active} aria-labelledby={`etapa-${index}-titulo`} className={active ? "animate-fade-up" : undefined}>
      <div className="bg-surface rounded-lg border border-line p-5 sm:p-8">
        <p className="label-mono text-muted mb-2">Etapa {String(index + 1).padStart(2, "0")}</p>
        <h2 id={`etapa-${index}-titulo`} data-step-title tabIndex={-1} className="font-display font-semibold tracking-[-0.03em] text-2xl sm:text-3xl text-ink outline-none">{title}</h2>
        {description && <p className="text-sm text-muted mt-2">{description}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </section>
  );
}

export default function NovoProjetoPage() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const createMutation = useCreateProject();
  const [memberSearch, setMemberSearch]       = useState("");
  const [searchResults, setSearchResults]     = useState<any[]>([]);
  const [searching, setSearching]             = useState(false);
  const [selectedMembers, setSelectedMembers] = useState<any[]>([]);
  const [apiError, setApiError]               = useState("");
  const [selectedAreas, setSelectedAreas]     = useState<string[]>([]);
  const [aiLoadingTags, setAiLoadingTags]     = useState(false);
  const [step, setStep]                     = useState(0);
  const errorRef = useRef<HTMLDivElement>(null);
  const wizardRef = useRef<HTMLDivElement>(null);
  const stepMounted = useRef(false);

  const { register, handleSubmit, watch, setValue, setError, trigger, setFocus, getFieldState, formState: { errors, isSubmitting } } = useForm<ProjectSchema>({
    resolver: zodResolver(projectCreateSchema),
    reValidateMode: "onChange", // erros da etapa somem ao corrigir (só valida após a 1ª tentativa)
    defaultValues: { vacancies: 5, custo: 0 },
  });

  const lastStep = STEPS.length - 1;

  // Foco no primeiro campo com erro da etapa (area é input hidden: foca o primeiro chip).
  const focusFirstError = (fields: (keyof ProjectSchema)[]) => {
    const first = fields.find((f) => getFieldState(f).error);
    if (!first) return;
    if (first === "area") wizardRef.current?.querySelector<HTMLElement>("fieldset button")?.focus();
    else setFocus(first);
  };

  const goNext = async () => {
    const fields = STEP_FIELDS[step];
    if (fields.length && !(await trigger(fields))) {
      focusFirstError(fields);
      return;
    }
    setStep((s) => Math.min(s + 1, lastStep));
  };

  // Leva à primeira etapa com erro e foca o campo.
  const goToFirstErrorStep = (names: string[]) => {
    const idx = STEP_FIELDS.findIndex((fs) => fs.some((f) => names.includes(f)));
    if (idx < 0) return;
    setStep(idx);
    setTimeout(() => focusFirstError(STEP_FIELDS[idx].filter((f) => names.includes(f))), 0);
  };

  useEffect(() => {
    if (!stepMounted.current) { stepMounted.current = true; return; }
    wizardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    wizardRef.current?.querySelector<HTMLElement>(`#etapa-${step}-titulo`)?.focus({ preventScroll: true });
  }, [step]);

  const currentVacancies   = Number(watch("vacancies")) || 1;
  const maxExtraMembers    = Math.max(0, currentVacancies - 1);
  const memberLimitReached = selectedMembers.length >= maxExtraMembers;

  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.push("/auth/login");
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    if (apiError) errorRef.current?.focus();
  }, [apiError]);

  useEffect(() => {
    if (memberSearch.length < 2) { setSearchResults([]); return; }
    const t = setTimeout(async () => {
      try {
        setSearching(true);
        const { data } = await usersApi.search(memberSearch);
        setSearchResults(Array.isArray(data) ? data : []);
      } catch {
        setSearchResults([]);
      } finally { setSearching(false); }
    }, 400);
    return () => clearTimeout(t);
  }, [memberSearch]);

  const toggleArea = (area: string) => {
    setSelectedAreas((prev) => {
      const next = prev.includes(area) ? prev.filter((a) => a !== area) : [...prev, area];
      setValue("area", next[0] || "", { shouldValidate: true });
      return next;
    });
  };

  const addMember = (member: any) => {
    if (selectedMembers.length >= maxExtraMembers) return;
    if (!selectedMembers.find((m) => m.id === member.id)) {
      setSelectedMembers((prev) => [...prev, member]);
    }
    setMemberSearch(""); setSearchResults([]);
  };

  const removeMember = (id: string) => setSelectedMembers((prev) => prev.filter((m) => m.id !== id));

  const onSubmit = async (data: ProjectSchema) => {
    try {
      setApiError("");
      if (selectedAreas.length === 0) { setApiError("Selecione pelo menos uma área temática."); setStep(0); return; }
      const totalMembers = selectedMembers.length + 1;
      if (totalMembers > Number(data.vacancies)) {
        setApiError(`Você adicionou ${selectedMembers.length} membro${selectedMembers.length !== 1 ? "s" : ""} mas definiu apenas ${data.vacancies} vaga${Number(data.vacancies) !== 1 ? "s" : ""}. Aumente as vagas ou remova membros.`);
        return;
      }
      await createMutation.mutateAsync({
        title:               data.title,
        description:         data.description,
        area:                selectedAreas[0].toUpperCase(),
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
        memberIds:           selectedMembers.map((m) => m.id),
      });
      toast.success("Projeto publicado com sucesso!", {
        description: "Seu projeto já está visível para outros usuários.",
      });
      router.push("/dashboard");
    } catch (err: any) {
      // Erros de validação da API aparecem no próprio campo; o formulário continua preenchido.
      const failed: string[] = [];
      for (const [field, message] of Object.entries(getFieldErrors(err))) {
        if (field in projectCreateSchema.shape) { setError(field as keyof ProjectSchema, { message }); failed.push(field); }
      }
      if (failed.length) goToFirstErrorStep(failed);
      const msg = getErrorMessage(err, "Erro ao criar projeto.");
      setApiError(msg);
      toast.error("Erro ao publicar projeto", { description: msg });
    }
  };

  if (isLoading) return null;

  const areaError = selectedAreas.length === 0 && errors.area?.message ? "Selecione pelo menos uma área" : undefined;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 md:py-16">
      <Link href="/dashboard" className="inline-flex items-center gap-1.5 min-h-11 text-sm text-muted hover:text-ink mb-2 transition-colors">
        <ArrowLeft size={14} /> Dashboard
      </Link>

      <PageHeader label="Projetos" title="Criar Projeto" description="Preencha os dados do seu projeto de extensão" />

      {apiError && (
        <div ref={errorRef} tabIndex={-1} role="alert" className="mb-4 p-3 rounded bg-bad-soft border border-bad/30 text-bad text-sm outline-none">{apiError}</div>
      )}

      <div ref={wizardRef} className="scroll-mt-20">
      <Stepper steps={STEPS} current={step} onStepClick={setStep} />

      <form
        onSubmit={handleSubmit(onSubmit, (errs) => goToFirstErrorStep(Object.keys(errs)))}
        onKeyDown={(e) => {
          // Enter em campo de etapa intermediária avança em vez de enviar; na busca de membros nunca envia.
          const el = e.target as HTMLElement;
          if (e.key !== "Enter" || el.tagName !== "INPUT") return;
          if (el.getAttribute("aria-label") === "Buscar usuário") { e.preventDefault(); return; }
          if (step < lastStep) { e.preventDefault(); void goNext(); }
        }}
        className="flex flex-col gap-6"
      >

        {/* ── Básico ── */}
        <StepPanel index={0} active={step === 0} title="Identificação" description="Dê um nome e descreva o projeto.">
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
              {areaError && <p role="alert" className="text-xs text-bad">{areaError}</p>}
            </fieldset>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="tags-projeto" className="text-sm font-medium text-ink">Tags (separadas por ponto)</label>
              <div className="flex gap-2">
                <input id="tags-projeto" placeholder="Ex: soldagem. mecatrônica. automação" className="flex-1 min-w-0 h-11 sm:h-10 rounded border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-faint outline-none hover:border-ink/60 focus:border-signal focus:ring-2 focus:ring-signal/25" {...register("tags")} />
                <Button
                  type="button"
                  variant="secondary"
                  disabled={aiLoadingTags}
                  onClick={async () => {
                    const title = watch("title");
                    const description = watch("description");
                    if (!title) return toast.error("Preencha o título antes de sugerir tags.");
                    setAiLoadingTags(true);
                    try {
                      const { data } = await aiApi.suggestTags({ title, description, area: selectedAreas[0] });
                      // Soma às tags digitadas, sem repetir (BUG-05).
                      setValue("tags", joinTags(parseTags(`${watch("tags") ?? ""}. ${data.result}`)));
                      toast.success("Tags sugeridas pela IA! Revise e edite à vontade.");
                    } catch (err) {
                      toast.error(getErrorMessage(err, "Não foi possível sugerir tags. Preencha manualmente."));
                    } finally {
                      setAiLoadingTags(false);
                    }
                  }}
                  className="flex-shrink-0"
                >
                  <Sparkles size={14} />
                  {aiLoadingTags ? "Gerando..." : "Sugerir"}
                </Button>
              </div>
            </div>
          </div>
        </StepPanel>

        {/* ── Vagas e Datas ── */}
        <StepPanel index={1} active={step === 1} title="Vagas e prazos" description="Defina quantas vagas e quando começa.">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input label="Vagas disponíveis *" type="number" min={1} max={100} error={errors.vacancies?.message} {...register("vacancies")} />
            <Input label="Data de início" type="date" {...register("startDate")} />
            <Input label="Prazo de inscrição" type="date" {...register("applicationDeadline")} />
          </div>
        </StepPanel>

        {/* ── Detalhes técnicos ── */}
        <StepPanel index={2} active={step === 2} title="Detalhes técnicos" description="Duração, custo e escopo do projeto.">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Duração estimada *" placeholder="Ex: 6 meses, 1 ano" error={errors.tempo?.message} {...register("tempo")} />
            <Input label="Custo previsto (R$)" type="number" min={0} placeholder="0" {...register("custo")} />
          </div>
          <div className="mt-4">
            <Textarea label="Escopo detalhado *" rows={3} placeholder="Descreva o escopo técnico e as entregas esperadas (mínimo de 5 caracteres)..." error={errors.escopo?.message} {...register("escopo")} />
          </div>
        </StepPanel>

        {/* ── Contato ── */}
        <StepPanel index={3} active={step === 3} title="Contato">
          <p className="text-sm text-muted mb-4">Facilite o contato de quem tiver interesse no projeto.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="E-mail de contato público" type="email" placeholder="contato@projeto.com" error={errors.contactEmail?.message} {...register("contactEmail")} />
            <Input label="Informações adicionais" placeholder="Ex: LinkedIn, WhatsApp do grupo, Discord..." {...register("contactInfo")} />
          </div>
        </StepPanel>

        {/* ── Membros iniciais ── */}
        <StepPanel index={4} active={step === 4} title="Membros do grupo">
          <p className="text-sm text-muted mb-4">
            Você é adicionado automaticamente. Pessoas adicionadas aqui entram direto no grupo sem precisar pedir.
            Depois, outros usuários poderão solicitar entrada pelo projeto.
          </p>

          {memberLimitReached && (
            <div className="p-3 mb-3 rounded bg-warn-soft border border-warn/30 text-warn text-sm">
              Limite atingido — você definiu {currentVacancies} vaga{currentVacancies !== 1 ? "s" : ""} e já
              selecionou {selectedMembers.length} membro{selectedMembers.length !== 1 ? "s" : ""} (+ você).
            </div>
          )}

          {selectedMembers.length > 0 && (
            <ul className="flex flex-wrap gap-2 mb-3">
              {selectedMembers.map((m) => (
                <li key={m.id} className="flex items-center gap-1 bg-ink/[0.06] border border-line rounded-full pl-3 text-sm text-ink">
                  <span className="font-medium">{m.name}</span>
                  <button type="button" onClick={() => removeMember(m.id)} aria-label={`Remover ${m.name}`} className="w-11 h-11 sm:w-8 sm:h-8 inline-flex items-center justify-center text-muted hover:text-bad">
                    <X size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <Input
            type="text"
            aria-label="Buscar usuário"
            leftIcon={<Search size={15} />}
            value={memberSearch}
            onChange={(e) => setMemberSearch(e.target.value)}
            placeholder="Buscar usuário pelo nome ou e-mail..."
          />

          {searchResults.length > 0 && (
            <div className="mt-1 border border-line rounded-lg bg-surface overflow-hidden animate-fade-in">
              {searchResults.map((u) => (
                <button key={u.id} type="button" onClick={() => addMember(u)}
                  className="w-full min-h-11 flex items-center gap-3 px-3 py-2 hover:bg-sunken text-left transition-colors">
                  <Avatar name={u.name} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink truncate">{u.name}</p>
                    <p className="text-xs text-muted truncate">{u.email}</p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {searching && <p aria-live="polite" className="text-xs text-muted mt-2">Buscando usuários...</p>}
        </StepPanel>

        {/* ── Actions ── */}
        <StepperNav
          current={step}
          total={STEPS.length}
          onBack={() => setStep((s) => Math.max(s - 1, 0))}
          onNext={goNext}
          cancel={
            <Link href="/dashboard" className="contents">
              <Button type="button" variant="secondary" size="lg">Cancelar</Button>
            </Link>
          }
          submit={
            <Button type="submit" size="lg" loading={isSubmitting}>
              {isSubmitting ? "Publicando..." : "Publicar projeto"}
            </Button>
          }
        />
      </form>
      </div>
    </div>
  );
}
