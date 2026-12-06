"use client";

import { useEffect, useState, useMemo, useId, isValidElement, cloneElement } from "react";
import { parseTags, joinTags } from "@/lib/utils";
import { getErrorMessage } from "@/lib/api/errors";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, AlertCircle, Pencil, UserPlus } from "lucide-react";
import { Button, Card, Chip, EmptyState, Skeleton } from "@/components/ui";
import { ImageUpload } from "@/components/ui/ImageUpload";
import { RichTextarea } from "@/components/ui/RichTextarea";
import { usePublication, useUpdatePublication, useDashboardProjects, useMarkNotificationRead, useNotificationSummary } from "@/lib/hooks/useQueries";
import { useAuth } from "@/contexts/auth";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { uploadImage } from "@/lib/api/axios";

/* ── Helpers de formulário (mesmos da page de criação) ────────────── */

function FieldGroup({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  const uid = useId();
  // Associa o rótulo ao controle quando o filho é um único input/select/textarea.
  const single = isValidElement<{ id?: string }>(children) && typeof children.type === "string" && ["input", "select", "textarea"].includes(children.type);
  const body = single ? cloneElement(children as React.ReactElement<{ id?: string }>, { id: uid }) : children;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={single ? uid : undefined} className="text-sm font-medium text-ink">
        {label}{required && <span className="text-bad ml-0.5">*</span>}
      </label>
      {body}
    </div>
  );
}

const inp = "w-full h-11 sm:h-10 rounded border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-faint outline-none transition-all hover:border-ink/60 focus:border-signal focus:ring-2 focus:ring-signal/25";
const ta  = "w-full rounded border border-line-strong bg-surface p-3 text-sm text-ink placeholder:text-faint resize-none outline-none transition-all hover:border-ink/60 focus:border-signal focus:ring-2 focus:ring-signal/25";
const sel = inp;
const lockedBox = "h-11 sm:h-10 w-full rounded border border-line bg-sunken px-3 flex items-center text-muted text-sm cursor-not-allowed";

/* ── Formulários por tipo ─────────────────────────────────────────── */

function FormArticle({ form, set, projects }: any) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <FieldGroup label="Título" required><input className={inp} value={form.title} onChange={e => set({ ...form, title: e.target.value })} placeholder="Título do artigo" /></FieldGroup>
      <FieldGroup label="Ano" required><input type="number" min="1900" max="2100" className={inp} value={form.year} onChange={e => set({ ...form, year: e.target.value })} /></FieldGroup>
      <FieldGroup label="Resumo / Abstract" required><RichTextarea rows={3} value={form.abstract} onChange={(v) => set({ ...form, abstract: v })} placeholder="Descreva o conteúdo e contribuições..." /></FieldGroup>
      <FieldGroup label="Projeto vinculado" required>
        <div className={lockedBox}>
          {projects.find((p: any) => p.id === form.projectId)?.title ?? "Projeto vinculado"}
        </div>
      </FieldGroup>
      <FieldGroup label="Revista / Evento"><input className={inp} value={form.journal} onChange={e => set({ ...form, journal: e.target.value })} placeholder="Ex: IEEE Transactions, SBRC 2024" /></FieldGroup>
      <FieldGroup label="DOI"><input className={inp} value={form.doi} onChange={e => set({ ...form, doi: e.target.value })} placeholder="10.xxxx/xxxxx" /></FieldGroup>
      <FieldGroup label="Link Zenodo"><input className={inp} value={form.zenodoLink} onChange={e => set({ ...form, zenodoLink: e.target.value })} placeholder="https://zenodo.org/..." /></FieldGroup>
      <FieldGroup label="Palavras-chave (separadas por ponto)"><input className={inp} value={form.tags} onChange={e => set({ ...form, tags: e.target.value })} placeholder="Ex: iot. machine learning" /></FieldGroup>
    </div>
  );
}

function FormReport({ form, set, projects }: any) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <FieldGroup label="Título" required><input className={inp} value={form.title} onChange={e => set({ ...form, title: e.target.value })} placeholder="Título do relatório" /></FieldGroup>
      <FieldGroup label="Ano" required><input type="number" min="1900" max="2100" className={inp} value={form.year} onChange={e => set({ ...form, year: e.target.value })} /></FieldGroup>
      <FieldGroup label="Resumo" required><RichTextarea rows={3} value={form.abstract} onChange={(v) => set({ ...form, abstract: v })} placeholder="Descreva o conteúdo..." /></FieldGroup>
      <div className="flex flex-col gap-4">
        <FieldGroup label="Projeto vinculado" required>
          <div className={lockedBox}>
            {projects.find((p: any) => p.id === form.projectId)?.title ?? "Projeto vinculado"}
          </div>
        </FieldGroup>
      </div>
      <FieldGroup label="Orientador (se houver)"><input className={inp} value={form.advisor} onChange={e => set({ ...form, advisor: e.target.value })} placeholder="Nome do orientador" /></FieldGroup>
      <FieldGroup label="Tipo de relatório">
        <select className={sel} value={form.reportType} onChange={e => set({ ...form, reportType: e.target.value })}>
          <option value="">Selecione</option>
          <option value="Técnico">Técnico</option>
          <option value="Parcial">Parcial</option>
          <option value="Final">Final</option>
        </select>
      </FieldGroup>
      <FieldGroup label="Versão (ex: v1.0, v2.0)"><input className={inp} value={form.version} onChange={e => set({ ...form, version: e.target.value })} placeholder="v1.0" /></FieldGroup>
      <FieldGroup label="Número do relatório"><input className={inp} value={form.reportNumber} onChange={e => set({ ...form, reportNumber: e.target.value })} placeholder="Ex: REL-2025-001" /></FieldGroup>
      <FieldGroup label="Instituição"><input className={inp} value={form.institution} onChange={e => set({ ...form, institution: e.target.value })} placeholder="Nome da instituição" /></FieldGroup>
      <FieldGroup label="Link do PDF / Arquivo"><input className={inp} value={form.zenodoLink} onChange={e => set({ ...form, zenodoLink: e.target.value })} placeholder="https://..." /></FieldGroup>
      <FieldGroup label="DOI (se publicado)"><input className={inp} value={form.doi} onChange={e => set({ ...form, doi: e.target.value })} placeholder="10.xxxx/xxxxx" /></FieldGroup>
      <FieldGroup label="Palavras-chave (separadas por ponto)"><input className={inp} value={form.tags} onChange={e => set({ ...form, tags: e.target.value })} placeholder="Ex: automação. controle" /></FieldGroup>
    </div>
  );
}

function FormPresentation({ form, set, projects }: any) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <FieldGroup label="Título" required><input className={inp} value={form.title} onChange={e => set({ ...form, title: e.target.value })} placeholder="Título da apresentação" /></FieldGroup>
      <FieldGroup label="Data" required><input type="date" className={inp} value={form.eventDate} onChange={e => set({ ...form, eventDate: e.target.value })} /></FieldGroup>
      <FieldGroup label="Resumo" required><RichTextarea rows={3} value={form.abstract} onChange={(v) => set({ ...form, abstract: v })} placeholder="Descreva o conteúdo..." /></FieldGroup>
      <div className="flex flex-col gap-4">
        <FieldGroup label="Evento *"><input className={inp} value={form.journal} onChange={e => set({ ...form, journal: e.target.value })} placeholder="Ex: SBRC 2025, TechConf..." /></FieldGroup>
      </div>
      <FieldGroup label="Projeto vinculado">
        <div className={lockedBox}>
          {projects.find((p: any) => p.id === form.projectId)?.title ?? "Projeto vinculado"}
        </div>
      </FieldGroup>
      <FieldGroup label="Tipo de apresentação">
        <select className={sel} value={form.presentationType} onChange={e => set({ ...form, presentationType: e.target.value })}>
          <option value="">Selecione</option>
          <option value="Oral">Oral</option>
          <option value="Pôster">Pôster</option>
          <option value="Demo">Demo</option>
        </select>
      </FieldGroup>
      <FieldGroup label="Local"><input className={inp} value={form.location} onChange={e => set({ ...form, location: e.target.value })} placeholder="Cidade, Estado ou Online" /></FieldGroup>
      <FieldGroup label="Carga horária (horas)"><input type="number" min="0" className={inp} value={form.workload} onChange={e => set({ ...form, workload: e.target.value })} placeholder="Ex: 4" /></FieldGroup>
      <FieldGroup label="Link do arquivo (PDF/PPT)"><input className={inp} value={form.zenodoLink} onChange={e => set({ ...form, zenodoLink: e.target.value })} placeholder="https://..." /></FieldGroup>
      <FieldGroup label="Link do certificado"><input className={inp} value={form.certificate} onChange={e => set({ ...form, certificate: e.target.value })} placeholder="https://..." /></FieldGroup>
      <FieldGroup label="Palavras-chave (separadas por ponto)"><input className={inp} value={form.tags} onChange={e => set({ ...form, tags: e.target.value })} placeholder="Ex: apresentação. evento" /></FieldGroup>
    </div>
  );
}

function FormThesis({ form, set, projects }: any) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <FieldGroup label="Título" required><input className={inp} value={form.title} onChange={e => set({ ...form, title: e.target.value })} placeholder="Título do TCC/monografia" /></FieldGroup>
      <FieldGroup label="Ano" required><input type="number" min="1900" max="2100" className={inp} value={form.year} onChange={e => set({ ...form, year: e.target.value })} /></FieldGroup>
      <FieldGroup label="Resumo" required><RichTextarea rows={3} value={form.abstract} onChange={(v) => set({ ...form, abstract: v })} placeholder="Descreva o conteúdo e contribuições..." /></FieldGroup>
      <div className="flex flex-col gap-4">
        <FieldGroup label="Orientador *"><input className={inp} value={form.advisor} onChange={e => set({ ...form, advisor: e.target.value })} placeholder="Nome do orientador" /></FieldGroup>
      </div>
      <FieldGroup label="Curso *"><input className={inp} value={form.course} onChange={e => set({ ...form, course: e.target.value })} placeholder="Ex: Engenharia de Computação" /></FieldGroup>
      <FieldGroup label="Instituição *"><input className={inp} value={form.institution} onChange={e => set({ ...form, institution: e.target.value })} placeholder="Nome da universidade/faculdade" /></FieldGroup>
      <FieldGroup label="Área de pesquisa *"><input className={inp} value={form.researchArea} onChange={e => set({ ...form, researchArea: e.target.value })} placeholder="Ex: Inteligência Artificial" /></FieldGroup>
      <FieldGroup label="Projeto vinculado">
        <div className={lockedBox}>
          {projects.find((p: any) => p.id === form.projectId)?.title ?? "Projeto vinculado"}
        </div>
      </FieldGroup>
      <FieldGroup label="Coorientador"><input className={inp} value={form.coAdvisor} onChange={e => set({ ...form, coAdvisor: e.target.value })} placeholder="Nome do coorientador (se houver)" /></FieldGroup>
      <FieldGroup label="Número de páginas"><input type="number" min="1" className={inp} value={form.pages} onChange={e => set({ ...form, pages: e.target.value })} placeholder="Ex: 98" /></FieldGroup>
      <FieldGroup label="Banca examinadora"><input className={inp} value={form.committee} onChange={e => set({ ...form, committee: e.target.value })} placeholder="Membros separados por vírgula" /></FieldGroup>
      <FieldGroup label="Nota final"><input className={inp} value={form.grade} onChange={e => set({ ...form, grade: e.target.value })} placeholder="Ex: 9.5 ou Aprovado" /></FieldGroup>
      <FieldGroup label="Link do PDF (arquivo final)"><input className={inp} value={form.zenodoLink} onChange={e => set({ ...form, zenodoLink: e.target.value })} placeholder="https://..." /></FieldGroup>
      <FieldGroup label="DOI (se publicado)"><input className={inp} value={form.doi} onChange={e => set({ ...form, doi: e.target.value })} placeholder="10.xxxx/xxxxx" /></FieldGroup>
      <FieldGroup label="Repositório GitHub"><input className={inp} value={form.github} onChange={e => set({ ...form, github: e.target.value })} placeholder="https://github.com/..." /></FieldGroup>
      <FieldGroup label="Palavras-chave (separadas por ponto)" required><input className={inp} value={form.tags} onChange={e => set({ ...form, tags: e.target.value })} placeholder="Ex: tcc. engenharia" /></FieldGroup>
    </div>
  );
}

/* ── Parseia metadados extras do abstract ────────────────────────── */

function parseAbstract(raw: string): { abstract: string; extras: Record<string, string> } {
  const extras: Record<string, string> = {};
  const sepIdx = raw.indexOf("\n\n---\n");
  if (sepIdx === -1) return { abstract: raw, extras };
  const abstract = raw.slice(0, sepIdx).trim();
  const tail = raw.slice(sepIdx + 5);
  tail.split(" | ").forEach((kv) => {
    const colon = kv.indexOf(": ");
    if (colon > 0) extras[kv.slice(0, colon).trim()] = kv.slice(colon + 2).trim();
  });
  return { abstract, extras };
}

/* ── Constantes ──────────────────────────────────────────────────── */

const EMPTY_FORM = {
  title: "", abstract: "", year: new Date().getFullYear().toString(), projectId: "",
  authors: "", journal: "", doi: "", zenodoLink: "", tags: "",
  content: "", images: "", references: "",
  advisor: "", reportType: "", version: "", reportNumber: "", institution: "",
  eventDate: "", presentationType: "", location: "", workload: "", certificate: "",
  course: "", researchArea: "", coAdvisor: "", pages: "", committee: "", grade: "", github: "",
};

const TYPE_LABELS_FORM: Record<string, string> = {
  ARTICLE:      "Artigo Científico",
  REPORT:       "Relatório Técnico",
  PRESENTATION: "Apresentação",
  THESIS:       "TCC / Monografia",
};

/* ── Página de edição ────────────────────────────────────────────── */

export default function EditarPublicacaoPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();

  const { data: publication, isLoading: pubLoading } = usePublication(id);
  const { data: myProjectsRaw = [] } = useDashboardProjects(isAuthenticated);
  const updateMutation  = useUpdatePublication();
  const markReadMut     = useMarkNotificationRead();
  const { data: notifSummary } = useNotificationSummary(true);

  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [pubType, setPubType] = useState("ARTICLE");
  const [formError, setFormError] = useState("");
  const [selectedAuthors, setSelectedAuthors] = useState<any[]>([]);
  const [loaded, setLoaded] = useState(false);
  const isRevisionRequested = (publication as any)?.revisionRequested === true;

  const myProjects = Array.isArray(myProjectsRaw) ? myProjectsRaw : [];

  // Busca membros do projeto selecionado para o author picker
  const selectedProject = myProjects.find((p: any) => p.id === form.projectId);

  // Redirect se não autenticado
  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.push("/auth/login");
  }, [authLoading, isAuthenticated, router]);

  // Preenche formulário com os dados da publicação
  useEffect(() => {
    if (!publication || loaded) return;

    const raw = publication as any;
    const { abstract, extras } = parseAbstract(raw.abstract || "");
    const typeUpper = (raw.type || "article").toUpperCase();

    setPubType(typeUpper);
    setSelectedAuthors(raw.authors || []);

    const newForm = { ...EMPTY_FORM };
    newForm.title = raw.title || "";
    newForm.abstract = abstract;
    newForm.year = String(raw.year || new Date().getFullYear());
    newForm.projectId = raw.project?.id || raw.projectId || "";
    newForm.journal = raw.journal || "";
    newForm.doi = raw.doi || "";
    newForm.zenodoLink = raw.downloadUrl || raw.zenodoLink || "";
    newForm.tags = joinTags(raw.tags || []);
    newForm.content = raw.content || "";
    newForm.images = (raw.images || []).join("\n");
    newForm.references = (raw.references || []).join("\n");

    // Extras do abstract
    newForm.authors = extras["Autores"] || (raw.authors || []).map((a: any) => a.name).join(", ");
    newForm.advisor = extras["Orientador"] || "";
    newForm.reportType = extras["Tipo"] || "";
    newForm.version = extras["Versão"] || "";
    newForm.reportNumber = extras["Nº"] || "";
    newForm.institution = extras["Instituição"] || "";
    newForm.presentationType = extras["Tipo"] || "";
    newForm.location = extras["Local"] || "";
    newForm.workload = extras["Carga horária"]?.replace("h", "") || "";
    newForm.certificate = extras["Certificado"] || "";
    newForm.eventDate = extras["Data"] || "";
    newForm.course = extras["Curso"] || "";
    newForm.researchArea = extras["Área"] || "";
    newForm.coAdvisor = extras["Coorientador"] || "";
    newForm.pages = extras["Páginas"] || "";
    newForm.committee = extras["Banca"] || "";
    newForm.grade = extras["Nota"] || "";
    newForm.github = extras["GitHub"] || "";

    setForm(newForm);
    setLoaded(true);
  }, [publication, loaded]);

  // Check permission — autor da publicação, criador, ou líder do projeto
  const canEdit = useMemo(() => {
    if (!publication || !user) return false;
    const raw = publication as any;
    return (
      raw.authors?.some((a: any) => a.id === user.id) ||
      raw.userId === user.id ||
      raw.createdBy === user.id ||
      raw.authorId === user.id ||
      raw.project?.ownerId === user.id ||
      raw.project?.professorId === user.id ||
      raw.project?.professor?.id === user.id
    );
  }, [publication, user]);

  // D11 (BUG-04): em revisão, o professor responsável só envia sugestões, mesmo sendo coautor (a API devolve 403).
  const reviewerOnly = useMemo(() => {
    const raw = publication as any;
    if (!raw || !user) return false;
    const inReview = raw.approved === false || raw.revisionRequested === true;
    return inReview && raw.project?.ownerId === user.id && raw.userId !== user.id;
  }, [publication, user]);

  // Build abstract with extras (same logic as create page)
  const buildAbstractWithExtras = () => {
    let abs = form.abstract;
    const extras: string[] = [];
    if (pubType === "REPORT") {
      if (form.advisor)      extras.push(`Orientador: ${form.advisor}`);
      if (form.reportType)   extras.push(`Tipo: ${form.reportType}`);
      if (form.version)      extras.push(`Versão: ${form.version}`);
      if (form.reportNumber) extras.push(`Nº: ${form.reportNumber}`);
      if (form.institution)  extras.push(`Instituição: ${form.institution}`);
    }
    if (pubType === "PRESENTATION") {
      if (form.journal)           extras.push(`Evento: ${form.journal}`);
      if (form.presentationType)  extras.push(`Tipo: ${form.presentationType}`);
      if (form.location)          extras.push(`Local: ${form.location}`);
      if (form.workload)          extras.push(`Carga horária: ${form.workload}h`);
      if (form.certificate)       extras.push(`Certificado: ${form.certificate}`);
      if (form.eventDate)         extras.push(`Data: ${form.eventDate}`);
    }
    if (pubType === "THESIS") {
      if (form.advisor)      extras.push(`Orientador: ${form.advisor}`);
      if (form.coAdvisor)    extras.push(`Coorientador: ${form.coAdvisor}`);
      if (form.course)       extras.push(`Curso: ${form.course}`);
      if (form.institution)  extras.push(`Instituição: ${form.institution}`);
      if (form.researchArea) extras.push(`Área: ${form.researchArea}`);
      if (form.pages)        extras.push(`Páginas: ${form.pages}`);
      if (form.committee)    extras.push(`Banca: ${form.committee}`);
      if (form.grade)        extras.push(`Nota: ${form.grade}`);
      if (form.github)       extras.push(`GitHub: ${form.github}`);
    }
    return extras.length > 0 ? `${abs}\n\n---\n${extras.join(" | ")}` : abs;
  };

  const handleUpdate = async () => {
    try {
      setFormError("");
      if (!form.title.trim())    { setFormError("Título obrigatório"); return; }
      if (!form.abstract.trim()) { setFormError("Resumo obrigatório"); return; }
      const yearNum = parseInt(form.year);
      if (isNaN(yearNum) || yearNum < 1900 || yearNum > 2100) { setFormError("Ano inválido"); return; }

      const finalYear = pubType === "PRESENTATION" && form.eventDate
        ? parseInt(form.eventDate.slice(0, 4)) || yearNum
        : yearNum;

      await updateMutation.mutateAsync({
        id,
        data: {
          title:      form.title,
          abstract:   buildAbstractWithExtras(),
          content:    form.content || undefined,
          images:     form.images ? form.images.split("\n").map(u => u.trim()).filter(Boolean) : [],
          references: form.references ? form.references.split("\n").map(r => r.trim()).filter(Boolean) : [],
          type:       pubType,
          year:       finalYear,
          journal:    form.journal    || undefined,
          doi:        form.doi        || undefined,
          zenodoLink: form.zenodoLink || undefined,
          tags:       parseTags(form.tags),
          projectId:  form.projectId || undefined,
          authorIds:  Array.from(new Set([...selectedAuthors.map((a: any) => a.id), user?.id])).filter(Boolean),
        },
      });

      // Redireciona de volta. O servidor já limpou as notificações de sugestão.
      toast.success(isRevisionRequested ? "Revisão enviada para aprovação" : "Alterações salvas", {
        description: isRevisionRequested ? "O professor responsável foi notificado." : undefined,
      });
      router.push(isRevisionRequested ? "/dashboard?tab=requests" : `/publicacoes/${id}`);
    } catch (err: any) {
      setFormError(getErrorMessage(err, "Erro ao atualizar publicação."));
    }
  };

  /* ── Loading ── */
  if (pubLoading || authLoading) {
    return (
      <div aria-busy="true" className="max-w-[720px] mx-auto px-4 sm:px-6 py-8 md:py-12 space-y-6">
        <span className="sr-only">Carregando…</span>
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  /* ── Sem permissão ── */
  if (reviewerOnly) {
    return (
      <div className="max-w-[720px] mx-auto px-4 sm:px-6 py-12 md:py-16">
        <h1 className="sr-only">Publicação em revisão</h1>
        <EmptyState
          icon={<Pencil size={24} />}
          title="Publicação em revisão"
          description="Como professor responsável, durante a revisão você envia sugestões, aprova ou recusa. Os autores fazem as alterações."
          action={
            <div className="flex flex-col items-center gap-3">
              <a href="/ajuda#editar-na-revisao" className="text-sm text-ink underline decoration-signal decoration-2 underline-offset-4">Saiba mais</a>
              <Link href={`/publicacoes/${id}`}>
                <Button variant="secondary"><ArrowLeft size={15} /> Voltar e enviar sugestão</Button>
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  if (!canEdit) {
    return (
      <div className="max-w-[720px] mx-auto px-4 sm:px-6 py-12 md:py-16">
        <h1 className="sr-only">Sem permissão</h1>
        <EmptyState
          icon={<Pencil size={24} />}
          title="Sem permissão"
          description="Você não tem permissão para editar esta publicação."
          action={
            <Link href={`/publicacoes/${id}`}>
              <Button variant="secondary"><ArrowLeft size={15} /> Voltar</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-[720px] mx-auto px-4 sm:px-6 py-8 md:py-12">

      {/* Back */}
      <Link href={`/publicacoes/${id}`} className="inline-flex items-center gap-1.5 min-h-11 text-sm text-muted hover:text-ink transition-colors mb-4">
        <ArrowLeft size={15} /> Voltar para publicação
      </Link>

      <header className="pb-6 mb-8 border-b border-line">
        <p className="label-mono text-muted flex items-center gap-2 mb-2">
          <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-signal" /> Publicações
        </p>
        <h1 className="font-display font-semibold text-[30px] md:text-[44px] leading-[1.05] tracking-[-0.035em] text-sheen">Editar <span className="font-serif italic font-normal tracking-normal">publicação</span></h1>
        <p className="mt-2 text-sm">
          <a href={isRevisionRequested ? "/ajuda#corrigir-reenviar" : "/ajuda#editar-na-revisao"} className="text-ink underline decoration-signal decoration-2 underline-offset-4">Como funciona a revisão?</a>
        </p>
      </header>

      <div className="space-y-6">

        {/* Seletor de tipo */}
        <Card className="p-5 sm:p-6">
          <h2 className="label-mono text-muted mb-3">01 · Tipo de publicação</h2>
          <div className="flex flex-wrap gap-2">
            {Object.entries(TYPE_LABELS_FORM).map(([val, lbl]) => (
              <Chip key={val} active={pubType === val} onClick={() => setPubType(val)}>
                {lbl}
              </Chip>
            ))}
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <h2 className="label-mono text-muted mb-5">02 · Dados: {TYPE_LABELS_FORM[pubType]}</h2>

          {formError && (
            <div role="alert" className="flex items-center gap-2 p-3 mb-4 rounded bg-bad-soft border border-bad/30 text-bad text-sm">
              <AlertCircle size={14} /> {formError}
            </div>
          )}

          {pubType === "ARTICLE"      && <FormArticle      form={form} set={setForm} projects={myProjects} />}
          {pubType === "REPORT"       && <FormReport       form={form} set={setForm} projects={myProjects} />}
          {pubType === "PRESENTATION" && <FormPresentation form={form} set={setForm} projects={myProjects} />}
          {pubType === "THESIS"       && <FormThesis       form={form} set={setForm} projects={myProjects} />}
        </Card>

          {/* ── Author Picker ── */}
          {form.projectId && selectedProject?.members?.length > 0 && (
            <Card className="p-5 sm:p-6">
              <h2 className="label-mono text-muted mb-3 flex items-center gap-2">
                <UserPlus size={14} /> 03 · Autores do projeto
              </h2>
              <p className="text-xs text-muted mb-3">Clique nos membros para adicioná-los como autores.</p>
              <div className="flex flex-wrap gap-2">
                {(selectedProject.members ?? []).map((m: any) => {
                  const isCurrentUser = m.id === user?.id;
                  const isSelected = isCurrentUser || selectedAuthors.some((a: any) => a.id === m.id);
                  return (
                    <Chip
                      key={m.id}
                      active={isSelected}
                      className={cn(isCurrentUser && "cursor-default")}
                      onClick={() => {
                        if (isCurrentUser) return;
                        setSelectedAuthors((prev: any[]) =>
                          isSelected ? prev.filter((a: any) => a.id !== m.id) : [...prev, { id: m.id, name: m.name }]
                        );
                      }}
                    >
                      {m.name}
                    </Chip>
                  );
                })}
              </div>
              {selectedAuthors.length > 0 && (
                <p className="text-xs text-muted mt-2">
                  {selectedAuthors.length + (selectedAuthors.some((a:any) => a.id === user?.id) ? 0 : 1)} membro(s) selecionado(s) - Você será incluído automaticamente.
                </p>
              )}
            </Card>
          )}

          {/* ── Conteúdo completo + Imagens + Referências ── */}
          <Card className="p-5 sm:p-6">
          <h2 className="label-mono text-muted mb-5">04 · Conteúdo, imagens e referências</h2>
          <div className="grid gap-4">
            <FieldGroup label="Texto completo / Explicação detalhada">
              <RichTextarea
                rows={6}
                minRows={6}
                value={form.content}
                onChange={(v) => setForm({ ...form, content: v })}
                placeholder="Texto extenso, metodologia, resultados, conclusões... Use ![descrição](url) para imagens inline."
              />
              <p className="text-xs text-muted mt-1">
                Use <code className="bg-sunken px-1 rounded text-[11px] font-mono">![descrição](url)</code> para imagens inline.
              </p>
            </FieldGroup>
            <FieldGroup label="Imagens (opcional)">
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  className="min-h-11 cursor-pointer rounded border border-dashed border-line-strong hover:bg-sunken px-4 py-2.5 text-center transition-colors text-sm text-muted hover:text-ink"
                  onClick={() => {
                    const input = document.createElement("input");
                    input.type = "file";
                    input.accept = "image/*";
                    input.onchange = async (e: any) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        const url = await uploadImage(file);
                        const existing = form.images ? form.images.split("\n").filter(Boolean) : [];
                        setForm({ ...form, images: [...existing, url].join("\n") });
                      } catch (err) {
                        toast.error("Erro ao fazer upload da imagem.", { description: getErrorMessage(err) });
                      }
                    };
                    input.click();
                  }}
                >
                  Clique para fazer upload de imagem
                </button>
                <div className="flex gap-2">
                  <input
                    type="url"
                    placeholder="Ou cole uma URL de imagem..."
                    className={cn(inp, "flex-1")}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        const val = (e.target as HTMLInputElement).value.trim();
                        if (val) {
                          const existing = form.images ? form.images.split("\n").filter(Boolean) : [];
                          if (!existing.includes(val)) setForm({ ...form, images: [...existing, val].join("\n") });
                          (e.target as HTMLInputElement).value = "";
                        }
                      }
                    }}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={(e) => {
                      const input = (e.currentTarget.previousSibling as HTMLInputElement);
                      const val = input?.value.trim();
                      if (val) {
                        const existing = form.images ? form.images.split("\n").filter(Boolean) : [];
                        if (!existing.includes(val)) setForm({ ...form, images: [...existing, val].join("\n") });
                        input.value = "";
                      }
                    }}
                  >Adicionar</Button>
                </div>
              </div>
              {form.images && form.images.split("\n").filter(Boolean).length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {form.images.split("\n").filter(Boolean).map((url: string, i: number) => (
                    <div key={i} className="relative group">
                      <img src={url} alt="" className="w-16 h-16 rounded object-cover border border-line" />
                      <button
                        type="button"
                        aria-label={`Remover imagem ${i + 1}`}
                        onClick={() => setForm({ ...form, images: form.images.split("\n").filter((_: string, j: number) => j !== i).join("\n") })}
                        className="absolute -top-2 -right-2 w-6 h-6 rounded bg-bad text-paper text-xs flex items-center justify-center"
                      >×</button>
                    </div>
                  ))}
                </div>
              )}
            </FieldGroup>
            <FieldGroup label="Referências bibliográficas (uma por linha, opcional)">
              <textarea
                rows={5}
                className={ta}
                value={form.references}
                onChange={e => setForm({ ...form, references: e.target.value })}
                placeholder={"SOBRENOME, N. Título do trabalho. Ano. Available from: https://...\nSOBRENOME, N., SOBRENOME, N. Título do artigo. Revista, v. X, n. Y, p. Z. Ano."}
              />
            </FieldGroup>
          </div>
          </Card>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
          <Link href={`/publicacoes/${id}`}>
            <Button variant="secondary" className="w-full sm:w-auto">Cancelar</Button>
          </Link>
          <Button onClick={handleUpdate} loading={updateMutation.isPending}>
            <Pencil size={14} /> {isRevisionRequested ? "Reenviar para aprovação" : "Salvar alterações"}
          </Button>
        </div>
      </div>
    </div>
  );
}
