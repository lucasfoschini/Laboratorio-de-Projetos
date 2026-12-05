"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft, BookOpen, Calendar, Download, FileText,
  GraduationCap, Presentation, Tag as TagIcon, User, Users, Building2,
  ClipboardList, Globe, MapPin, Clock, Award, Github, Hash,
  Pencil, MessageSquare,
} from "lucide-react";
import { Button, Skeleton, Card, Tag, DataList, EmptyState, Textarea } from "@/components/ui";
import { Modal } from "@/components/ui/Modal";
import { RichContent } from "@/components/ui/RichContent";
import { TYPE_LABELS } from "@/lib/utils";
import { usePublication, useSuggestPublication } from "@/lib/hooks/useQueries";
import { useAuth } from "@/contexts/auth";
import { getErrorMessage } from "@/lib/api/errors";
import type { Publication, PublicationType } from "@/types";
import { toast } from "sonner";

function parseAbstract(raw: string): { abstract: string; extras: Record<string, string> } {
  const extras: Record<string, string> = {};
  const sepIdx = raw.indexOf("\n\n---\n");
  if (sepIdx === -1) return { abstract: raw, extras };
  const abstract = raw.slice(0, sepIdx).trim();
  raw.slice(sepIdx + 5).split(" | ").forEach((kv) => {
    const colon = kv.indexOf(": ");
    if (colon > 0) extras[kv.slice(0, colon).trim()] = kv.slice(colon + 2).trim();
  });
  return { abstract, extras };
}

function DetailRow({ icon, label, value, href }: { icon: React.ReactNode; label: string; value: string; href?: string }) {
  if (!value) return null;
  return (
    <div className="flex items-start gap-3 py-2.5">
      <div className="text-muted flex-shrink-0 mt-0.5">{icon}</div>
      <div className="min-w-0 flex-1">
        <p className="label-mono text-muted">{label}</p>
        {href ? (
          <a href={href} target="_blank" rel="noopener noreferrer"
            className="text-sm text-ink underline decoration-signal decoration-2 underline-offset-4 break-all">
            {value}
          </a>
        ) : (
          <p className="text-sm text-ink break-words">{value}</p>
        )}
      </div>
    </div>
  );
}

function ArticleDetails({ extras, pub }: { extras: Record<string, string>; pub: Publication }) {
  return (<>
    <DetailRow icon={<BookOpen size={14} />} label="Revista / Evento" value={pub.journal || ""} />
    <DetailRow icon={<Hash size={14} />} label="DOI" value={pub.doi || ""} href={pub.doi ? `https://doi.org/${pub.doi}` : undefined} />
    <DetailRow icon={<Globe size={14} />} label="Link Zenodo" value={pub.downloadUrl || ""} href={pub.downloadUrl || undefined} />
  </>);
}
function ReportDetails({ extras, pub }: { extras: Record<string, string>; pub: Publication }) {
  return (<>
    <DetailRow icon={<User size={14} />} label="Orientador" value={extras["Orientador"] || ""} />
    <DetailRow icon={<ClipboardList size={14} />} label="Tipo de relatório" value={extras["Tipo"] || ""} />
    <DetailRow icon={<FileText size={14} />} label="Versão" value={extras["Versão"] || ""} />
    <DetailRow icon={<Hash size={14} />} label="Número" value={extras["Nº"] || ""} />
    <DetailRow icon={<Building2 size={14} />} label="Instituição" value={extras["Instituição"] || ""} />
    <DetailRow icon={<Hash size={14} />} label="DOI" value={pub.doi || ""} href={pub.doi ? `https://doi.org/${pub.doi}` : undefined} />
    <DetailRow icon={<Download size={14} />} label="Arquivo" value={pub.downloadUrl || ""} href={pub.downloadUrl || undefined} />
  </>);
}
function PresentationDetails({ extras, pub }: { extras: Record<string, string>; pub: Publication }) {
  return (<>
    <DetailRow icon={<Globe size={14} />} label="Evento" value={extras["Evento"] || pub.journal || ""} />
    <DetailRow icon={<Presentation size={14} />} label="Tipo" value={extras["Tipo"] || ""} />
    <DetailRow icon={<MapPin size={14} />} label="Local" value={extras["Local"] || ""} />
    <DetailRow icon={<Clock size={14} />} label="Carga horária" value={extras["Carga horária"] || ""} />
    <DetailRow icon={<Calendar size={14} />} label="Data" value={extras["Data"] || ""} />
    <DetailRow icon={<Award size={14} />} label="Certificado" value={extras["Certificado"] || ""} href={extras["Certificado"] || undefined} />
    <DetailRow icon={<Download size={14} />} label="Arquivo" value={pub.downloadUrl || ""} href={pub.downloadUrl || undefined} />
  </>);
}
function ThesisDetails({ extras, pub }: { extras: Record<string, string>; pub: Publication }) {
  return (<>
    <DetailRow icon={<User size={14} />} label="Orientador" value={extras["Orientador"] || ""} />
    <DetailRow icon={<Users size={14} />} label="Coorientador" value={extras["Coorientador"] || ""} />
    <DetailRow icon={<GraduationCap size={14} />} label="Curso" value={extras["Curso"] || ""} />
    <DetailRow icon={<Building2 size={14} />} label="Instituição" value={extras["Instituição"] || ""} />
    <DetailRow icon={<TagIcon size={14} />} label="Área de pesquisa" value={extras["Área"] || ""} />
    <DetailRow icon={<FileText size={14} />} label="Páginas" value={extras["Páginas"] || ""} />
    <DetailRow icon={<Users size={14} />} label="Banca examinadora" value={extras["Banca"] || ""} />
    <DetailRow icon={<Award size={14} />} label="Nota final" value={extras["Nota"] || ""} />
    <DetailRow icon={<Github size={14} />} label="GitHub" value={extras["GitHub"] || ""} href={extras["GitHub"] || undefined} />
    <DetailRow icon={<Hash size={14} />} label="DOI" value={pub.doi || ""} href={pub.doi ? `https://doi.org/${pub.doi}` : undefined} />
    <DetailRow icon={<Download size={14} />} label="Arquivo" value={pub.downloadUrl || ""} href={pub.downloadUrl || undefined} />
  </>);
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="label-mono text-muted pb-3 mb-5 border-b border-line flex items-center gap-2"><span aria-hidden="true" className="w-1 h-1 rounded-full bg-signal" />{children}</h2>;
}

export default function PublicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const { data: rawPub, isLoading, isError, refetch } = usePublication(id);
  const suggestMut = useSuggestPublication();
  const [showSuggest,    setShowSuggest]    = useState(false);
  const [suggestionText, setSuggestionText] = useState("");

  if (isLoading) return (
    <div aria-busy="true" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 space-y-6">
      <span className="sr-only">Carregando…</span>
      <Skeleton className="h-5 w-48" />
      <Skeleton className="h-6 w-24" />
      <Skeleton className="h-10 w-full max-w-2xl" />
      <Skeleton className="h-20 w-full" />
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,68ch)_1fr] gap-10">
        <div className="space-y-4">{[1,2,3,4].map(i => <Skeleton key={i} className="h-5 w-full" />)}</div>
        <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-10 w-full" />)}</div>
      </div>
    </div>
  );

  if (isError || !rawPub) return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
      <h1 className="sr-only">Publicação não encontrada</h1>
      <EmptyState
        icon={<BookOpen size={24} />}
        title="Publicação não encontrada"
        description="Não foi possível carregar esta publicação."
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => refetch()}>Tentar novamente</Button>
            <Button variant="secondary" size="sm" onClick={() => router.push("/publicacoes")}><ArrowLeft size={15} /> Voltar para publicações</Button>
          </div>
        }
      />
    </div>
  );

  const pub = rawPub as Publication;
  const { abstract, extras } = parseAbstract(pub.abstract);
  const typeLower = pub.type as PublicationType;
  const raw = pub as any;
  const isProfessor = isAuthenticated && !!user?.id && (
    raw.project?.ownerId === user.id ||
    raw.project?.professorId === user.id || raw.project?.professor?.id === user.id
  );
  const isAuthor = isAuthenticated && !!user?.id && (
    pub.authors?.some((a: any) => a.id === user.id) ||
    raw.userId === user.id || raw.createdBy === user.id || raw.authorId === user.id
  );
  // D11 (BUG-04): em revisão, o professor responsável só sugere (mesmo sendo coautor); edita depois de aprovada.
  const inReview  = raw.approved === false || raw.revisionRequested === true;
  const isCreator = isAuthenticated && raw.userId === user?.id;
  const reviewerOnly = isProfessor && inReview && !isCreator;
  const canEdit   = isAuthor && !reviewerOnly;
  const DetailsMap: Record<string, React.FC<{ extras: Record<string, string>; pub: Publication }>> = {
    article: ArticleDetails, report: ReportDetails,
    presentation: PresentationDetails, thesis: ThesisDetails,
  };
  const Specific = DetailsMap[typeLower];
  const authorNames = pub.authors.map((a: { id: string; name: string }) => a.name).join(", ");

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">

      {/* Modal de sugestão */}
      <Modal
        open={showSuggest}
        onClose={() => setShowSuggest(false)}
        label="REVISÃO"
        title="Enviar sugestão de revisão"
        footer={<>
          <Button variant="secondary" onClick={() => setShowSuggest(false)}>Cancelar</Button>
          <Button
            loading={suggestMut.isPending}
            disabled={!suggestionText.trim()}
            onClick={async () => {
              try {
                await suggestMut.mutateAsync({ id: pub.id, suggestion: suggestionText });
                toast.success("Sugestões enviadas", {
                  description: "Os autores foram notificados para revisar a publicação.",
                });
                setShowSuggest(false);
                router.push("/dashboard?tab=requests");
              } catch (err) {
                toast.error("Não foi possível enviar as sugestões", { description: getErrorMessage(err) });
              }
            }}
          >
            <MessageSquare size={14} /> Enviar sugestão
          </Button>
        </>}
      >
        <p className="text-sm text-muted mb-4">
          O autor receberá sua sugestão por e-mail e notificação, podendo editar e reenviar para aprovação.
        </p>
        <Textarea
          aria-label="Sugestão de revisão"
          rows={5}
          value={suggestionText}
          onChange={e => setSuggestionText(e.target.value)}
          placeholder="Descreva as alterações necessárias antes de aprovar..."
          autoFocus
        />
      </Modal>

      {/* Barra superior */}
      <div className="flex items-center justify-between mb-6">
        <Link href="/publicacoes"
          className="inline-flex items-center gap-1.5 min-h-11 text-sm text-muted hover:text-ink transition-colors">
          <ArrowLeft size={15} />
          <span className="hidden sm:inline">Voltar para publicações</span>
          <span className="sm:hidden">Voltar</span>
        </Link>
        <div className="flex gap-2">
          {canEdit && (
            <Link href={`/publicacoes/${pub.id}/editar`}>
              <Button variant="secondary" size="sm" aria-label="Editar"><Pencil size={14} /> <span className="hidden sm:inline">Editar</span></Button>
            </Link>
          )}
          {isProfessor && (!isAuthor || reviewerOnly) && (
            <Button
              variant="secondary"
              size="sm"
              aria-label="Enviar sugestão"
              onClick={() => { setShowSuggest(true); setSuggestionText(""); }}
            >
              <MessageSquare size={14} /> <span className="hidden sm:inline">Sugestão</span>
            </Button>
          )}
        </div>
      </div>

      {/* Cabeçalho */}
      <header className="pb-10 mb-10 border-b border-line">
        <p className="label-mono text-muted flex items-center gap-2 mb-4">
          <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-signal" />
          <span className="text-ink">{TYPE_LABELS[typeLower] || typeLower}</span>
          <span aria-hidden="true" className="w-0.5 h-0.5 rounded-full bg-muted" />
          <span className="tabular-nums">{pub.year}</span>
        </p>
        <h1 className="font-display font-semibold text-[30px] md:text-[48px] leading-[1.05] tracking-[-0.035em] text-sheen break-words max-w-4xl mb-8">
          {pub.title}
        </h1>
        <DataList
          cols={4}
          items={[
            { label: "TIPO", value: TYPE_LABELS[typeLower] || typeLower },
            { label: "AUTOR(ES)", value: <span className="whitespace-normal break-words">{authorNames}</span> },
            { label: "ANO", value: String(pub.year) },
            {
              label: "PROJETO",
              value: pub.project
                ? <Link href={`/projetos/${pub.project.id}`} className="underline decoration-signal decoration-2 underline-offset-4">{pub.project.title}</Link>
                : "—",
            },
          ]}
        />
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,72ch)_1fr] gap-10">

        {/* Conteúdo principal */}
        <div className="space-y-10 min-w-0">

          <section>
            <SectionTitle>Resumo</SectionTitle>
            <p className="text-[17px] text-ink leading-[1.8] whitespace-pre-line break-words">{abstract}</p>
          </section>

          {pub.content && (
            <section>
              <SectionTitle>Texto completo</SectionTitle>
              <RichContent text={pub.content} className="text-[17px]" />
            </section>
          )}

          {pub.references && pub.references.length > 0 && (
            <section>
              <SectionTitle>Referências</SectionTitle>
              <ol className="list-decimal list-inside space-y-3">
                {pub.references.map((ref, idx) => {
                  const urlMatch = ref.match(/(https?:\/\/[^\s]+)\s*$/);
                  if (urlMatch) {
                    const textPart = ref.slice(0, ref.lastIndexOf(urlMatch[1])).trim();
                    return (
                      <li key={idx} className="text-sm text-ink leading-relaxed">
                        {textPart}{" "}
                        <a href={urlMatch[1]} target="_blank" rel="noopener noreferrer" className="underline decoration-signal decoration-2 underline-offset-4 break-all">{urlMatch[1]}</a>
                      </li>
                    );
                  }
                  return <li key={idx} className="text-sm text-ink leading-relaxed">{ref}</li>;
                })}
              </ol>
            </section>
          )}

          {pub.images && pub.images.length > 0 && (
            <section>
              <SectionTitle>Imagens</SectionTitle>
              <div className="space-y-4">
                {pub.images.map((url, idx) => (
                  <div key={idx} className="bg-surface border border-line rounded-lg overflow-hidden">
                    <img src={url} alt={`Imagem ${idx + 1}`} className="max-w-full h-auto block" loading="lazy" />
                  </div>
                ))}
              </div>
            </section>
          )}

          {pub.tags.length > 0 && (
            <section>
              <SectionTitle>Palavras-chave</SectionTitle>
              <div className="flex flex-wrap gap-2">
                {pub.tags.map((tag) => <Tag key={tag} className="h-7 px-3 rounded-full">#{tag}</Tag>)}
              </div>
            </section>
          )}
        </div>

        {/* Ficha técnica */}
        <aside className="space-y-4 lg:self-start lg:sticky lg:top-24">
          <Card className="p-4 sm:p-5">
            <h2 className="label-mono text-muted mb-2">Informações</h2>
            <div className="divide-y divide-line">
              <DetailRow icon={<Calendar size={14} />} label="Ano" value={String(pub.year)} />
              {pub.journal && typeLower === "article" && (
                <DetailRow icon={<BookOpen size={14} />} label="Revista / Evento" value={pub.journal} />
              )}
              {Specific && <Specific extras={extras} pub={pub} />}
              <DetailRow icon={<Calendar size={14} />} label="Publicado em" value={new Date(pub.createdAt).toLocaleDateString("pt-BR")} />
            </div>
          </Card>

          {extras["Autores"] && (
            <Card className="p-4 sm:p-5">
              <h2 className="label-mono text-muted mb-2">Autores (texto)</h2>
              <p className="text-sm text-ink">{extras["Autores"]}</p>
            </Card>
          )}
        </aside>
      </div>
    </div>
  );
}
