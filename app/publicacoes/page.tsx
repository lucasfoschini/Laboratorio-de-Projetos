"use client";

import { useState, useMemo, useRef, useEffect, createContext, useContext, useId, isValidElement, cloneElement } from "react";
import { parseTags, joinTags } from "@/lib/utils";
import { BookOpen, Plus, Search, X, AlertCircle, UserPlus, Loader2, Sparkles } from "lucide-react";
import { useDebounce } from "@/lib/hooks/useDebounce";
import { Input, Select, Button, EmptyState, Skeleton, Card, Chip, PageHeader, DataList } from "@/components/ui";
import { Stepper, StepperNav, type StepItem } from "@/components/ui/Stepper";
import { Reveal } from "@/components/motion/Reveal";
import { Modal } from "@/components/ui/Modal";
import { PublicationCard } from "@/components/ui/PublicationCard";
import { RichTextarea } from "@/components/ui/RichTextarea";
import { usePublications, useCreatePublication, useDashboardProjects, useDeletePublication } from "@/lib/hooks/useQueries";
import { useAuth } from "@/contexts/auth";
import { cn } from "@/lib/utils";
import type { PublicationType } from "@/types";
import { aiApi, uploadImage } from "@/lib/api/axios";
import { toast } from "sonner";
import { getErrorMessage, getFieldErrors } from "@/lib/api/errors";

const TYPE_OPTIONS: { value: PublicationType | "all"; label: string }[] = [
  { value: "all",          label: "Todos"          },
  { value: "article",      label: "Artigos"        },
  { value: "report",       label: "Relatórios"     },
  { value: "presentation", label: "Apresentações"  },
  { value: "thesis",       label: "TCC/Monografia" },
];

/* ── Botão de sugestão IA ──────────────────────────────────────── */

function SuggestBtn({ onClick, loading }: { onClick: () => void; loading: boolean }) {
  return (
    <button
      type="button"
      disabled={loading}
      onClick={onClick}
      className="inline-flex items-center gap-1.5 px-3 h-11 sm:h-10 rounded bg-surface text-ink ring-1 ring-inset ring-line-strong text-xs font-semibold hover:bg-sunken transition-colors flex-shrink-0 disabled:opacity-50"
    >
      <Sparkles size={13} />
      {loading ? "Gerando..." : "Sugerir"}
    </button>
  );
}

/* ── Formulários por tipo ────────────────────────────────────────── */

// BUG-02: erros de validação por campo (da API ou do próprio formulário), mostrados junto ao campo.
const FieldErrorsContext = createContext<Record<string, string>>({});

function FieldGroup({ label, required, children, name, hint, className }: { label: string; required?: boolean; children: React.ReactNode; name?: string; hint?: string; className?: string }) {
  const errors = useContext(FieldErrorsContext);
  const error = name ? errors[name] : undefined;
  const uid = useId();
  // Associa o rótulo ao controle quando o filho é um único input/select/textarea.
  const single = isValidElement<{ id?: string }>(children) && typeof children.type === "string" && ["input", "select", "textarea"].includes(children.type);
  const body = single ? cloneElement(children as React.ReactElement<{ id?: string }>, { id: uid }) : children;
  return (
    <div data-invalid={error ? "true" : undefined} className={cn("flex flex-col gap-1.5", error && "[&_input]:border-bad [&_textarea]:border-bad [&_select]:border-bad", className)}>
      <label htmlFor={single ? uid : undefined} className="text-sm font-medium text-ink">{label}{required && <span className="text-bad ml-0.5">*</span>}</label>
      {body}
      {error
        ? <p role="alert" className="text-xs text-bad flex items-center gap-1"><AlertCircle size={12} /> {error}</p>
        : hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}

const inp = "w-full h-11 sm:h-10 rounded border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-faint outline-none transition-all hover:border-ink/60 focus:border-signal focus:ring-2 focus:ring-signal/25";
const ta  = "w-full rounded border border-line-strong bg-surface p-3 text-sm text-ink placeholder:text-faint resize-none outline-none transition-all hover:border-ink/60 focus:border-signal focus:ring-2 focus:ring-signal/25";
const sel = inp;

/** BUG-03/BUG-05: sugestões da IA. Não apaga o que o usuário escreveu: tags são somadas às
 *  existentes (sem repetir) e o resumo só é substituído com confirmação. Botão desabilitado durante a chamada. */
type PubForm = typeof EMPTY_FORM;
function useAiSuggest(form: PubForm, set: (updater: (f: PubForm) => PubForm) => void, pubType: string) {
  const [loadingTags, setLoadingTags]         = useState(false);
  const [loadingAbstract, setLoadingAbstract] = useState(false);
  // Resumo sugerido aguardando confirmação para substituir o texto atual.
  const [pendingAbstract, setPendingAbstract] = useState<string | null>(null);

  const suggestTags = async () => {
    if (loadingTags) return;
    if (!form.title.trim()) return toast.error("Preencha o título antes de pedir sugestões.");
    setLoadingTags(true);
    try {
      const { data } = await aiApi.suggestTags({ title: form.title, description: form.abstract || undefined, pubType });
      set((f) => ({ ...f, tags: mergeTags(f.tags, data.result) }));
      toast.success("Tags sugeridas! Revise e edite à vontade.");
    } catch (err) { toast.error(getErrorMessage(err, "Não foi possível sugerir tags. Preencha manualmente.")); }
    finally { setLoadingTags(false); }
  };

  const suggestAbstract = async () => {
    if (loadingAbstract) return;
    if (!form.title.trim()) return toast.error("Preencha o título antes de gerar o resumo.");
    setLoadingAbstract(true);
    try {
      const { data } = await aiApi.suggestAbstract({ title: form.title, pubType });
      if (form.abstract.trim()) { setPendingAbstract(data.result); return; }
      set((f) => ({ ...f, abstract: data.result }));
      toast.success("Resumo sugerido! Revise e edite antes de enviar.");
    } catch (err) { toast.error(getErrorMessage(err, "Não foi possível gerar o resumo. Escreva manualmente.")); }
    finally { setLoadingAbstract(false); }
  };

  const abstractModal = (
    <Modal
      open={pendingAbstract !== null}
      onClose={() => setPendingAbstract(null)}
      label="CONFIRMAÇÃO"
      title="Substituir o resumo atual?"
      footer={<>
        <Button type="button" variant="secondary" onClick={() => setPendingAbstract(null)}>Manter o meu</Button>
        <Button type="button" onClick={() => {
          const result = pendingAbstract;
          setPendingAbstract(null);
          if (result !== null) {
            set((f) => ({ ...f, abstract: result }));
            toast.success("Resumo sugerido! Revise e edite antes de enviar.");
          }
        }}>Substituir</Button>
      </>}
    >
      <p className="text-sm text-muted">O resumo atual será trocado pelo texto sugerido pela IA.</p>
    </Modal>
  );

  return { loadingTags, loadingAbstract, suggestTags, suggestAbstract, abstractModal };
}

/** Soma as tags sugeridas às digitadas, sem repetir. */
const mergeTags = (current: string, suggested: string) => joinTags(parseTags(`${current}. ${suggested}`));

/** Select de projeto compartilhado pelos formulários por tipo. */
function ProjectSelect({ form, set, projects }: any) {
  return (
    <FieldGroup label="Projeto vinculado" name="projectId" required>
      <select className={sel} value={form.projectId} onChange={e => set({ ...form, projectId: e.target.value })}>
        <option value="">Selecione um projeto</option>
        {projects.map((p: any) => <option key={p.id} value={p.id}>{p.title}</option>)}
      </select>
    </FieldGroup>
  );
}

// `part`: "content" = etapa Conteúdo; "links" = etapa Vínculos (campos do tipo que ligam a projeto, links e arquivos).
function FormArticle({ form, set, projects, part }: any) {
  const { loadingTags, loadingAbstract, suggestTags, suggestAbstract, abstractModal } = useAiSuggest(form, set, "ARTICLE");

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {part === "content" ? <>
      {abstractModal}
      <FieldGroup label="Título" name="title" required><input className={inp} value={form.title} onChange={e => set({ ...form, title: e.target.value })} placeholder="Título do artigo" /></FieldGroup>
      <FieldGroup label="Ano" name="year" required><input type="number" min="1900" max="2100" className={inp} value={form.year} onChange={e => set({ ...form, year: e.target.value })} /></FieldGroup>
      <FieldGroup className="md:col-span-2" label="Resumo / Abstract" name="abstract" hint="Mínimo de 10 caracteres." required>
        <div className="flex gap-2 items-start">
          <div className="flex-1"><RichTextarea rows={3} value={form.abstract} onChange={(v) => set({ ...form, abstract: v })} placeholder="Descreva o conteúdo e contribuições..." /></div>
          <div className="pt-0.5"><SuggestBtn onClick={suggestAbstract} loading={loadingAbstract} /></div>
        </div>
      </FieldGroup>
      <FieldGroup className="md:col-span-2" label="Palavras-chave (separadas por ponto)">
        <div className="flex gap-2"><input className={cn(inp, "flex-1")} value={form.tags} onChange={e => set({ ...form, tags: e.target.value })} placeholder="Ex: iot. machine learning" /><SuggestBtn onClick={suggestTags} loading={loadingTags} /></div>
      </FieldGroup>
      </> : <>
      <ProjectSelect form={form} set={set} projects={projects} />
      <FieldGroup label="Revista / Evento"><input className={inp} value={form.journal} onChange={e => set({ ...form, journal: e.target.value })} placeholder="Ex: IEEE Transactions, SBRC 2024" /></FieldGroup>
      <FieldGroup label="DOI"><input className={inp} value={form.doi} onChange={e => set({ ...form, doi: e.target.value })} placeholder="10.xxxx/xxxxx" /></FieldGroup>
      <FieldGroup label="Link Zenodo"><input className={inp} value={form.zenodoLink} onChange={e => set({ ...form, zenodoLink: e.target.value })} placeholder="https://zenodo.org/..." /></FieldGroup>
      </>}
    </div>
  );
}

function FormReport({ form, set, projects, part }: any) {
  const { loadingTags, loadingAbstract, suggestTags, suggestAbstract, abstractModal } = useAiSuggest(form, set, "REPORT");
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {part === "content" ? <>
      {abstractModal}
      <FieldGroup label="Título" name="title" required><input className={inp} value={form.title} onChange={e => set({ ...form, title: e.target.value })} placeholder="Título do relatório" /></FieldGroup>
      <FieldGroup label="Ano" name="year" required><input type="number" min="1900" max="2100" className={inp} value={form.year} onChange={e => set({ ...form, year: e.target.value })} /></FieldGroup>
      <FieldGroup className="md:col-span-2" label="Resumo" name="abstract" hint="Mínimo de 10 caracteres." required>
        <div className="flex gap-2 items-start"><div className="flex-1"><RichTextarea rows={3} value={form.abstract} onChange={(v) => set({ ...form, abstract: v })} placeholder="Descreva o conteúdo..." /></div><div className="pt-0.5"><SuggestBtn onClick={suggestAbstract} loading={loadingAbstract} /></div></div>
      </FieldGroup>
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
      <FieldGroup label="Palavras-chave (separadas por ponto)">
        <div className="flex gap-2"><input className={cn(inp, "flex-1")} value={form.tags} onChange={e => set({ ...form, tags: e.target.value })} placeholder="Ex: automação. controle" /><SuggestBtn onClick={suggestTags} loading={loadingTags} /></div>
      </FieldGroup>
      </> : <>
      <ProjectSelect form={form} set={set} projects={projects} />
      <FieldGroup label="Link do PDF / Arquivo"><input className={inp} value={form.zenodoLink} onChange={e => set({ ...form, zenodoLink: e.target.value })} placeholder="https://..." /></FieldGroup>
      <FieldGroup label="DOI (se publicado)"><input className={inp} value={form.doi} onChange={e => set({ ...form, doi: e.target.value })} placeholder="10.xxxx/xxxxx" /></FieldGroup>
      </>}
    </div>
  );
}

function FormPresentation({ form, set, projects, part }: any) {
  const { loadingTags, loadingAbstract, suggestTags, suggestAbstract, abstractModal } = useAiSuggest(form, set, "PRESENTATION");
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {part === "content" ? <>
      {abstractModal}
      <FieldGroup label="Título" name="title" required><input className={inp} value={form.title} onChange={e => set({ ...form, title: e.target.value })} placeholder="Título da apresentação" /></FieldGroup>
      <FieldGroup label="Data" required><input type="date" className={inp} value={form.eventDate} onChange={e => set({ ...form, eventDate: e.target.value })} /></FieldGroup>
      <FieldGroup className="md:col-span-2" label="Resumo" name="abstract" hint="Mínimo de 10 caracteres." required>
        <div className="flex gap-2 items-start"><div className="flex-1"><RichTextarea rows={3} value={form.abstract} onChange={(v) => set({ ...form, abstract: v })} placeholder="Descreva o conteúdo..." /></div><div className="pt-0.5"><SuggestBtn onClick={suggestAbstract} loading={loadingAbstract} /></div></div>
      </FieldGroup>
      <FieldGroup label="Evento *"><input className={inp} value={form.journal} onChange={e => set({ ...form, journal: e.target.value })} placeholder="Ex: SBRC 2025, TechConf..." /></FieldGroup>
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
      <FieldGroup className="md:col-span-2" label="Palavras-chave (separadas por ponto)">
        <div className="flex gap-2"><input className={cn(inp, "flex-1")} value={form.tags} onChange={e => set({ ...form, tags: e.target.value })} placeholder="Ex: apresentação. evento" /><SuggestBtn onClick={suggestTags} loading={loadingTags} /></div>
      </FieldGroup>
      </> : <>
      <ProjectSelect form={form} set={set} projects={projects} />
      <FieldGroup label="Link do arquivo (PDF/PPT)"><input className={inp} value={form.zenodoLink} onChange={e => set({ ...form, zenodoLink: e.target.value })} placeholder="https://..." /></FieldGroup>
      <FieldGroup label="Link do certificado"><input className={inp} value={form.certificate} onChange={e => set({ ...form, certificate: e.target.value })} placeholder="https://..." /></FieldGroup>
      </>}
    </div>
  );
}

function FormThesis({ form, set, projects, part }: any) {
  const { loadingTags, loadingAbstract, suggestTags, suggestAbstract, abstractModal } = useAiSuggest(form, set, "THESIS");
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {part === "content" ? <>
      {abstractModal}
      <FieldGroup label="Título" name="title" required><input className={inp} value={form.title} onChange={e => set({ ...form, title: e.target.value })} placeholder="Título do TCC/monografia" /></FieldGroup>
      <FieldGroup label="Ano" name="year" required><input type="number" min="1900" max="2100" className={inp} value={form.year} onChange={e => set({ ...form, year: e.target.value })} /></FieldGroup>
      <FieldGroup className="md:col-span-2" label="Resumo" name="abstract" hint="Mínimo de 10 caracteres." required>
        <div className="flex gap-2 items-start"><div className="flex-1"><RichTextarea rows={3} value={form.abstract} onChange={(v) => set({ ...form, abstract: v })} placeholder="Descreva o conteúdo e contribuições..." /></div><div className="pt-0.5"><SuggestBtn onClick={suggestAbstract} loading={loadingAbstract} /></div></div>
      </FieldGroup>
      <FieldGroup label="Orientador *"><input className={inp} value={form.advisor} onChange={e => set({ ...form, advisor: e.target.value })} placeholder="Nome do orientador" /></FieldGroup>
      <FieldGroup label="Coorientador"><input className={inp} value={form.coAdvisor} onChange={e => set({ ...form, coAdvisor: e.target.value })} placeholder="Nome do coorientador (se houver)" /></FieldGroup>
      <FieldGroup label="Curso *"><input className={inp} value={form.course} onChange={e => set({ ...form, course: e.target.value })} placeholder="Ex: Engenharia de Computação" /></FieldGroup>
      <FieldGroup label="Instituição *"><input className={inp} value={form.institution} onChange={e => set({ ...form, institution: e.target.value })} placeholder="Nome da universidade/faculdade" /></FieldGroup>
      <FieldGroup label="Área de pesquisa *"><input className={inp} value={form.researchArea} onChange={e => set({ ...form, researchArea: e.target.value })} placeholder="Ex: Inteligência Artificial" /></FieldGroup>
      <FieldGroup label="Número de páginas"><input type="number" min="1" className={inp} value={form.pages} onChange={e => set({ ...form, pages: e.target.value })} placeholder="Ex: 98" /></FieldGroup>
      <FieldGroup label="Banca examinadora"><input className={inp} value={form.committee} onChange={e => set({ ...form, committee: e.target.value })} placeholder="Membros separados por vírgula" /></FieldGroup>
      <FieldGroup label="Nota final"><input className={inp} value={form.grade} onChange={e => set({ ...form, grade: e.target.value })} placeholder="Ex: 9.5 ou Aprovado" /></FieldGroup>
      <FieldGroup className="md:col-span-2" label="Palavras-chave (separadas por ponto)" required>
        <div className="flex gap-2"><input className={cn(inp, "flex-1")} value={form.tags} onChange={e => set({ ...form, tags: e.target.value })} placeholder="Ex: tcc. engenharia" /><SuggestBtn onClick={suggestTags} loading={loadingTags} /></div>
      </FieldGroup>
      </> : <>
      <ProjectSelect form={form} set={set} projects={projects} />
      <FieldGroup label="Link do PDF (arquivo final)"><input className={inp} value={form.zenodoLink} onChange={e => set({ ...form, zenodoLink: e.target.value })} placeholder="https://..." /></FieldGroup>
      <FieldGroup label="DOI (se publicado)"><input className={inp} value={form.doi} onChange={e => set({ ...form, doi: e.target.value })} placeholder="10.xxxx/xxxxx" /></FieldGroup>
      <FieldGroup label="Repositório GitHub"><input className={inp} value={form.github} onChange={e => set({ ...form, github: e.target.value })} placeholder="https://github.com/..." /></FieldGroup>
      </>}
    </div>
  );
}

/* ── Página principal ────────────────────────────────────────────── */

const EMPTY_FORM = {
  title: "", abstract: "", year: new Date().getFullYear().toString(), projectId: "",
  authors: "", journal: "", doi: "", zenodoLink: "", tags: "",
  content: "", images: "", references: "",
  // report
  advisor: "", reportType: "", version: "", reportNumber: "", institution: "",
  // presentation
  eventDate: "", presentationType: "", location: "", workload: "", certificate: "",
  // thesis
  course: "", researchArea: "", coAdvisor: "", pages: "", committee: "", grade: "", github: "",
};

const TYPE_LABELS_FORM: Record<string, string> = {
  ARTICLE:      "Artigo Científico",
  REPORT:       "Relatório Técnico",
  PRESENTATION: "Apresentação",
  THESIS:       "TCC / Monografia",
};

const TYPE_HINTS: Record<string, string> = {
  ARTICLE:      "Trabalho para revista ou evento científico, com DOI e link Zenodo opcionais.",
  REPORT:       "Relatório técnico, parcial ou final, de um projeto.",
  PRESENTATION: "Apresentação oral, pôster ou demonstração em um evento.",
  THESIS:       "Trabalho de conclusão de curso ou monografia, com orientador e banca.",
};

const STEPS: StepItem[] = [
  { id: "tipo",     label: "Tipo"     },
  { id: "conteudo", label: "Conteúdo" },
  { id: "vinculos", label: "Vínculos" },
  { id: "revisao",  label: "Revisão"  },
];

const STEP_TEXT = [
  { title: "Que tipo de publicação?", hint: "O tipo define os campos das próximas etapas. Você pode trocar depois sem perder o que já digitou." },
  { title: "Conteúdo",                hint: "Título, resumo, palavras-chave e os dados específicos do tipo escolhido." },
  { title: "Vínculos e anexos",       hint: "Projeto, autores, links, imagens e referências." },
  { title: "Revisão",                 hint: "Confira os dados antes de enviar." },
];

/** Etapa (índice) em que cada campo do formulário aparece; usado para reabrir a etapa de um erro do servidor. */
const stepOfField = (key: string, pubType: string) =>
  key === "type" ? 0
  : ["title", "abstract", "year", "tags", "content"].includes(key) ? 1
  : key === "journal" ? (pubType === "PRESENTATION" ? 1 : 2)
  : ["projectId", "authorIds", "doi", "zenodoLink", "images", "references"].includes(key) ? 2
  : Infinity;

/** Foca o primeiro campo marcado como inválido (FieldGroup marca com data-invalid). */
const focusFirstInvalid = (root: HTMLElement | null) => {
  const el = root?.querySelector<HTMLElement>("[data-invalid] input, [data-invalid] textarea, [data-invalid] select");
  el?.focus();
  return !!el;
};

export default function PublicacoesPage() {
  const { isAuthenticated, user } = useAuth();

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);
  const [type,   setType]   = useState<PublicationType | "all">("all");
  const [year,   setYear]   = useState("all");
  const [showForm, setShowForm]     = useState(false);
  const [pubType,  setPubType]      = useState("ARTICLE");
  const [form,     setForm]         = useState({ ...EMPTY_FORM });
  const [formError, setFormError]   = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  // Editar o formulário apaga os avisos de campo (senão o aviso fica na tela depois de corrigido).
  const editForm: typeof setForm = (v) => { setForm(v); setFieldErrors({}); };
  const [selectedAuthors, setSelectedAuthors] = useState<any[]>([]);

  const {
    data: pubData,
    isLoading,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = usePublications();
  const { data: myProjectsRaw = [] } = useDashboardProjects(isAuthenticated);
  const createMutation = useCreatePublication();
  const deleteMutation = useDeletePublication();

  // Achata as páginas do infinite query num array único
  const publications = useMemo(
    () => pubData?.pages.flatMap((p) => p.data) ?? [],
    [pubData],
  );

  // Busca membros do projeto selecionado para o author picker

  // Filtra só projetos do usuário para o formulário
  const myProjects = Array.isArray(myProjectsRaw) ? myProjectsRaw : [];

  // IDs dos projetos onde o usuário é dono ou membro
  const myProjectIds = useMemo(() => new Set(myProjects.map((p: any) => p.id)), [myProjects]);

  const filtered = useMemo(() => {
    let result = [...publications];
    if (debouncedSearch.trim()) {
      const norm = (s?: string) => (s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
      const q = norm(debouncedSearch.trim());
      result = result.filter(p =>
        norm(p.title).includes(q) ||
        norm(p.abstract).includes(q) ||
        norm(p.user?.name).includes(q) ||
        p.authors?.some((a: any) => norm(a.name).includes(q)) ||
        p.tags?.some((t: string) => norm(t).includes(q)),
      );
    }
    if (type !== "all") result = result.filter(p => p.type === type);
    if (year !== "all") result = result.filter(p => String(p.year) === year);
    return result;
  }, [publications, debouncedSearch, type, year]);

  const yearOptions = useMemo(() => {
    const years = [...new Set(publications.map(p => String(p.year)))].sort((a, b) => Number(b) - Number(a));
    return [{ value: "all" as string, label: "Todos os anos" }, ...years.map(y => ({ value: y as string, label: y }))];
  }, [publications]);

  const countByType = useMemo(() =>
    publications.reduce((acc: Record<string, number>, p) => { acc[p.type] = (acc[p.type] ?? 0) + 1; return acc; }, {}),
  [publications]);

  const buildAbstractWithExtras = () => {
    const abs = form.abstract;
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

  // ── Assistente em etapas ──
  const [step, setStep] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const focusInvalidRef = useRef(false);
  const lastStep = STEPS.length - 1;

  // Troca de etapa: rola ao topo do painel e foca o título (ou o 1º campo inválido, se pedido).
  useEffect(() => {
    if (!showForm) return;
    panelRef.current?.scrollIntoView({ block: "start" });
    if (focusInvalidRef.current) { focusInvalidRef.current = false; if (focusFirstInvalid(panelRef.current)) return; }
    headingRef.current?.focus({ preventScroll: true });
  }, [step, showForm]);

  /** Mesmas regras que o envio já usava, separadas por etapa. Marca os erros e devolve se a etapa está válida. */
  const validateStep = (i: number) => {
    setFormError("");
    setFieldErrors({});
    if (i === 1) {
      // Mesmos mínimos da API (createPublicationSchema); o formulário continua preenchido.
      const localErrors: Record<string, string> = {};
      if (form.title.trim().length < 3)     localErrors.title    = form.title.trim() ? "O título deve ter pelo menos 3 caracteres." : "Informe o título.";
      if (form.abstract.trim().length < 10) localErrors.abstract = form.abstract.trim() ? "O resumo deve ter pelo menos 10 caracteres." : "Informe o resumo.";
      if (Object.keys(localErrors).length) { setFieldErrors(localErrors); setFormError("Revise os campos destacados."); return false; }
      const yearNum = parseInt(form.year);
      if (isNaN(yearNum) || yearNum < 1900 || yearNum > 2100) { setFieldErrors({ year: "Ano inválido" }); setFormError("Ano inválido"); return false; }
    }
    if (i === 2 && !form.projectId) { setFieldErrors({ projectId: "Selecione um projeto" }); setFormError("Selecione um projeto"); return false; }
    return true;
  };

  /** Leva à etapa com erro (ou, se já estiver nela, foca o primeiro campo inválido). */
  const goToInvalid = (target: number) => {
    if (target !== step) { focusInvalidRef.current = true; setStep(target); }
    else requestAnimationFrame(() => focusFirstInvalid(panelRef.current));
  };

  const next = () => {
    if (!validateStep(step)) { goToInvalid(step); return; }
    setStep((s) => Math.min(s + 1, lastStep));
  };

  const handleCreate = async () => {
    try {
      setFormError("");
      setFieldErrors({});
      for (const s of [1, 2]) if (!validateStep(s)) { goToInvalid(s); return; }
      const yearNum = parseInt(form.year);

      // Para PRESENTATION, o "year" vem da data do evento
      const finalYear = pubType === "PRESENTATION" && form.eventDate
        ? parseInt(form.eventDate.slice(0, 4)) || yearNum
        : yearNum;

      const { data: created } = await createMutation.mutateAsync({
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
        projectId:  form.projectId,
        authorIds:  Array.from(new Set([...selectedAuthors.map((a: any) => a.id), user?.id])).filter(Boolean),
      });
      setForm({ ...EMPTY_FORM });
      setSelectedAuthors([]);
      setShowForm(false);
      // Só o dono do projeto publica direto (regra C2); os demais casos vão para revisão.
      if (!(created as { approved?: boolean })?.approved) {
        toast.success("Publicação enviada para aprovação", {
          description: "O professor responsável foi notificado.",
        });
      } else {
        toast.success("Publicação criada com sucesso");
      }
    } catch (err: any) {
      const errs = getFieldErrors(err);
      setFieldErrors(errs);
      setFormError(getErrorMessage(err, "Não foi possível criar a publicação. Tente novamente."));
      const target = Math.min(...Object.keys(errs).map((k) => stepOfField(k, pubType)));
      if (Number.isFinite(target)) goToInvalid(target);
    }
  };

  const resetForm = () => { setForm({ ...EMPTY_FORM }); setFormError(""); setFieldErrors({}); setShowForm(false); setSelectedAuthors([]); setStep(0); };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">

      <Reveal>
        <PageHeader
          label="Publicações"
          title={<>Publicações <span className="font-serif italic font-normal tracking-normal">Acadêmicas</span></>}
          description="Produção científica e técnica gerada pelos projetos de extensão"
          actions={isAuthenticated && (
            <Button onClick={() => setShowForm(!showForm)} aria-expanded={showForm}>
              <Plus size={15} /> Nova publicação
            </Button>
          )}
        />
      </Reveal>

      {/* Formulário em etapas */}
      {showForm && isAuthenticated && (
        <div ref={panelRef} className="bg-surface rounded-lg border border-line p-5 sm:p-8 mb-8 scroll-mt-24">
          <div className="flex items-center justify-between mb-6">
            <p className="label-mono text-muted">Nova publicação</p>
            <button type="button" onClick={resetForm} aria-label="Fechar formulário" className="-mr-2 w-11 h-11 inline-flex items-center justify-center rounded text-muted hover:text-ink hover:bg-sunken transition-colors">
              <X size={16} />
            </button>
          </div>

          <Stepper steps={STEPS} current={step} onStepClick={setStep} />

          <form
            noValidate
            onSubmit={(e) => { e.preventDefault(); if (step === lastStep) handleCreate(); }}
            onKeyDown={(e) => {
              // Enter em campo de texto nas etapas intermediárias avança (valida) em vez de enviar; textarea mantém Enter.
              if (e.key === "Enter" && !e.defaultPrevented && step < lastStep && (e.target as HTMLElement).tagName === "INPUT") { e.preventDefault(); next(); }
            }}
          >
            <div key={step} className="animate-fade-up">
              <div className="mb-6">
                <p className="label-mono text-muted mb-2">Etapa {String(step + 1).padStart(2, "0")}</p>
                <h2 ref={headingRef} tabIndex={-1} className="font-display font-semibold text-2xl sm:text-3xl tracking-[-0.03em] leading-[1.1] text-ink outline-none">{STEP_TEXT[step].title}</h2>
                <p className="text-sm text-muted mt-2 max-w-prose">{STEP_TEXT[step].hint}</p>
              </div>

              {formError && (
                <div role="alert" className="flex items-center gap-2 p-3 mb-4 rounded bg-bad-soft border border-bad/30 text-bad text-sm">
                  <AlertCircle size={14} /> {formError}
                </div>
              )}

              <FieldErrorsContext.Provider value={fieldErrors}>
              {step === 0 && (
                <div role="group" aria-label="Tipo de publicação" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {Object.entries(TYPE_LABELS_FORM).map(([val, lbl]) => {
                    const on = pubType === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setPubType(val)}
                        className={cn(
                          "text-left rounded-lg border p-4 min-h-11 transition-colors duration-200",
                          on ? "border-signal bg-signal-soft" : "border-line bg-paper hover:border-line-strong hover:bg-ink/[0.03]",
                        )}
                      >
                        <span className="flex items-center justify-between gap-2">
                          <span className="font-display font-medium text-ink">{lbl}</span>
                          <span aria-hidden="true" className={cn("w-2.5 h-2.5 rounded-full border flex-shrink-0", on ? "bg-signal border-signal" : "border-line-strong")} />
                        </span>
                        <span className="block text-sm text-muted mt-1">{TYPE_HINTS[val]}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {(step === 1 || step === 2) && (<>
                {pubType === "ARTICLE"      && <FormArticle      part={step === 1 ? "content" : "links"} form={form} set={editForm} projects={myProjects} />}
                {pubType === "REPORT"       && <FormReport       part={step === 1 ? "content" : "links"} form={form} set={editForm} projects={myProjects} />}
                {pubType === "PRESENTATION" && <FormPresentation part={step === 1 ? "content" : "links"} form={form} set={editForm} projects={myProjects} />}
                {pubType === "THESIS"       && <FormThesis       part={step === 1 ? "content" : "links"} form={form} set={editForm} projects={myProjects} />}
              </>)}

              {step === 1 && (
                <div className="mt-5 pt-4 border-t border-line grid gap-4">
              <FieldGroup label="Texto completo / Explicação detalhada">
                <RichTextarea
                  rows={6}
                  minRows={6}
                  value={form.content}
                  onChange={(v) => setForm({ ...form, content: v })}
                  placeholder="Adicione uma explicação mais extensa, metodologia, resultados, conclusões... Para inserir imagens inline use: ![descrição](url) ou cole a URL da imagem em uma linha separada."
                />
                <p className="text-xs text-muted mt-1">Este texto aparecerá na página de detalhe, abaixo do resumo. Use <code className="bg-sunken px-1 rounded text-[11px] font-mono">![descrição](url)</code> para imagens inline.</p>
              </FieldGroup>
                </div>
              )}

              {step === 2 && (<>
            {/* ── Author Picker (membros do projeto selecionado) ── */}
            {(() => {
              const selectedProjectMembers = (myProjects.find((p: any) => p.id === form.projectId) as any)?.members ?? [];
              if (!form.projectId || selectedProjectMembers.length === 0) return null;
              return (
              <div className="mt-5 pt-4 border-t border-line">
                <div className="flex items-center gap-2 mb-2">
                  <UserPlus size={14} className="text-muted" />
                  <p className="text-sm font-medium text-ink">Selecionar autores do projeto</p>
                </div>
                <p className="text-xs text-muted mb-3">Clique nos membros do projeto para adicioná-los como autores. <a href="/ajuda#coautores" className="underline decoration-signal decoration-2 underline-offset-4 text-ink">Como funciona a coautoria?</a></p>
                <div className="flex flex-wrap gap-2">
                  {selectedProjectMembers.map((m: any) => {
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
              </div>
              );
            })()}
                <div className="mt-5 pt-4 border-t border-line grid gap-4">
              <FieldGroup label="Imagens (opcional)">
                <div className="flex flex-col gap-2">
                  {/* Upload de arquivo */}
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      className="flex-1 min-h-11 cursor-pointer rounded border border-dashed border-line-strong hover:bg-sunken px-4 py-2.5 text-center transition-colors text-sm text-muted hover:text-ink"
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
                  </div>
                  {/* URL manual */}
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
                {/* Preview das imagens adicionadas */}
                {form.images && form.images.split("\n").filter(Boolean).length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {form.images.split("\n").filter(Boolean).map((url, i) => (
                      <div key={i} className="relative group">
                        <img src={url} alt="" className="w-16 h-16 rounded object-cover border border-line" />
                        <button
                          type="button"
                          aria-label={`Remover imagem ${i + 1}`}
                          onClick={() => setForm({ ...form, images: form.images.split("\n").filter((_, j) => j !== i).join("\n") })}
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
                <p className="text-xs text-muted mt-1">Cada linha será uma referência numerada na publicação. Links são detectados automaticamente.</p>
              </FieldGroup>
                </div>
              </>)}
              </FieldErrorsContext.Provider>

              {step === lastStep && (() => {
                const projectTitle = (myProjects.find((p: any) => p.id === form.projectId) as any)?.title;
                const authorNames = [user?.name ?? "Você", ...selectedAuthors.filter((a: any) => a.id !== user?.id).map((a: any) => a.name)];
                const imgCount = form.images.split("\n").filter(Boolean).length;
                const refCount = form.references.split("\n").map((r) => r.trim()).filter(Boolean).length;
                return (
                  <div className="grid gap-4">
                    <DataList
                      items={[
                        { label: "Tipo", value: TYPE_LABELS_FORM[pubType] },
                        { label: pubType === "PRESENTATION" && form.eventDate ? "Data" : "Ano", value: pubType === "PRESENTATION" && form.eventDate ? form.eventDate : form.year },
                        { label: "Título", value: form.title },
                        { label: "Projeto", value: projectTitle },
                        { label: "Autores", value: authorNames.join(", ") },
                        { label: "Palavras-chave", value: parseTags(form.tags).join(", ") || "—" },
                        { label: "Texto completo", value: form.content.trim() ? "Informado" : "Não informado" },
                        { label: "Imagens", value: imgCount },
                        { label: "Referências", value: refCount },
                        { label: "Link", value: form.zenodoLink || "—" },
                      ]}
                    />
                    <div>
                      <p className="label-mono text-muted mb-1.5">Resumo, como será enviado</p>
                      <p className="text-sm text-ink whitespace-pre-line break-words max-h-56 overflow-auto rounded border border-line bg-paper p-3">{buildAbstractWithExtras()}</p>
                    </div>
                    {user?.role === "student" && <p className="text-sm text-muted">Ao enviar, a publicação fica aguardando aprovação do professor responsável.</p>}
                  </div>
                );
              })()}
            </div>

            <div className="mt-8">
              <StepperNav
                current={step}
                total={STEPS.length}
                onBack={() => setStep((s) => Math.max(s - 1, 0))}
                onNext={next}
                cancel={<Button type="button" variant="secondary" onClick={resetForm}>Cancelar</Button>}
                submit={
                  <Button type="submit" loading={createMutation.isPending}>
                    {user?.role === "student" ? "Enviar para aprovação" : `Publicar ${TYPE_LABELS_FORM[pubType]}`}
                  </Button>
                }
              />
            </div>
          </form>
        </div>
      )}

      {/* Stats cards */}
      <Reveal delay={80} className="grid grid-cols-2 md:grid-cols-4 gap-px bg-line border-y border-line mb-8">
        {TYPE_OPTIONS.filter(o => o.value !== "all").map(({ value, label }) => (
          <button key={value} type="button" aria-pressed={type === value} onClick={() => setType(value as PublicationType | "all")}
            className={cn("px-4 py-6 md:py-7 text-left transition-colors duration-200", type === value ? "bg-ink/[0.06]" : "bg-paper hover:bg-ink/[0.03]")}>
            <p className="font-mono font-medium text-4xl md:text-5xl leading-none tracking-[-0.04em] text-ink tabular-nums">{isLoading ? "—" : countByType[value] ?? 0}</p>
            <p className="label-mono text-muted mt-2 flex items-center gap-1.5">
              {type === value && <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-signal" />}
              {label}
            </p>
          </button>
        ))}
      </Reveal>

      {/* Filtros */}
      <div className="flex gap-3 flex-wrap items-center mb-6">
        <div className="flex-1 min-w-48">
          <Input aria-label="Buscar publicações" placeholder="Buscar por título, autor ou palavra-chave..." value={search} onChange={e => setSearch(e.target.value)} leftIcon={<Search size={15} />} /> {/* mantém search instantâneo para UX */}
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          {TYPE_OPTIONS.map(opt => (
            <Chip key={opt.value} active={type === opt.value} onClick={() => setType(opt.value as PublicationType | "all")}>
              {opt.label}
            </Chip>
          ))}
        </div>
        <Select aria-label="Filtrar por ano" className="sm:w-44" value={year} onChange={e => setYear(e.target.value)} options={yearOptions} />
        {(search || type !== "all" || year !== "all") && (
          <Button variant="ghost" size="sm" onClick={() => { setSearch(""); setType("all"); setYear("all"); }}>Limpar</Button>
        )}
      </div>

      <p aria-live="polite" className="label-mono text-muted mb-5">
        <span className="font-semibold text-ink">{filtered.length}</span> publicaç{filtered.length !== 1 ? "ões" : "ão"} encontrada{filtered.length !== 1 ? "s" : ""}
      </p>

      {isLoading ? (
        <div aria-busy="true" className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <span className="sr-only">Carregando…</span>
          {[1,2,3,4].map(i => (
            <Card key={i} className="p-5 space-y-3">
              <Skeleton className="h-6 w-24" />
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </Card>
          ))}
        </div>
      ) : isError ? (
        <EmptyState icon={<BookOpen size={24} />} title="Erro ao carregar publicações" description="Verifique sua conexão e tente novamente."
          action={<Button variant="secondary" size="sm" onClick={() => refetch()}>Tentar novamente</Button>} />
      ) : filtered.length === 0 ? (
        <EmptyState icon={<BookOpen size={24} />} title="Nenhuma publicação encontrada" description="Tente outros termos de busca ou remova os filtros."
          action={<Button variant="secondary" size="sm" onClick={() => { setSearch(""); setType("all"); setYear("all"); }}>Limpar filtros</Button>} />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((pub, i) => {
            const raw = pub as any;
            const isAuthor = isAuthenticated && user?.id && pub.authors?.some((a: any) => a.id === user.id);
            const isProjectOwner = isAuthenticated && user?.id && (raw.project?.ownerId === user.id || raw.project?.professorId === user.id || raw.project?.professor?.id === user.id);
            const isCreator = isAuthenticated && user?.id && (raw.userId === user.id || raw.createdBy === user.id || raw.authorId === user.id);
            const card = (
              <PublicationCard
                publication={pub}
                pending={(pub as any).approved === false && !!(isAuthor || isCreator)}
                canDelete={!!(isAuthor || isProjectOwner || isCreator)}
                canEdit={!!(isAuthor || isProjectOwner || isCreator)}
                onDelete={(id) => deleteMutation.mutate(id)}
                isDeleting={deleteMutation.isPending}
              />
            );
            // Reveal só nos primeiros cards.
            return i < 6
              ? <Reveal key={pub.id} delay={i * 60} className="min-w-0">{card}</Reveal>
              : <div key={pub.id} className="min-w-0">{card}</div>;
          })}
          </div>
          {hasNextPage && (
            <div className="flex justify-center mt-8">
              <Button variant="secondary" onClick={() => fetchNextPage()} loading={isFetchingNextPage} className="min-w-40">
                {isFetchingNextPage ? <><Loader2 size={14} className="animate-spin" /> Carregando...</> : "Carregar mais"}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
