"use client";

import { useEffect, useState, Suspense } from "react";
import { getErrorMessage } from "@/lib/api/errors";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import {
  ArrowRight, Bell, BookmarkCheck, CheckCircle2, FlaskConical,
  PlusCircle, Settings, Trash2, Users, XCircle, Pencil, X, Check, Inbox,
} from "lucide-react";
import { Badge, Avatar, Button, Input, Textarea, Skeleton, PageHeader, EmptyState } from "@/components/ui";
import { Modal } from "@/components/ui/Modal";
import { NotifIcon } from "@/components/ui/NotifIcon";
import { Tabs } from "@/components/ui/Tabs";
import { Reveal } from "@/components/motion/Reveal";
import { ProjectCard } from "@/components/ui/ProjectCard";
import { useAuth } from "@/contexts/auth";
import {
  useDashboardOverview, useApprovePublication, useNotificationSummary,
  usePendingPublications as usePendingPublicationsHook,
  useRejectPublication,
  useReviewRequest, useCancelRequest, useDeleteProject,
  useMarkNotificationRead,
} from "@/lib/hooks/useQueries";
import { adaptProject, adaptRequest } from "@/lib/adapters";

type Tab = "overview" | "projects" | "requests" | "subscriptions";
const TAB_KEYS: Tab[] = ["overview", "projects", "requests", "subscriptions"];

const REQ_STATUS: Record<string, { label: string; variant: "success" | "warning" | "danger" | "neutral" }> = {
  pending:  { label: "Aguardando", variant: "warning" },
  approved: { label: "Aprovado",   variant: "success" },
  rejected: { label: "Recusado",   variant: "danger"  },
};

const ROW_BTN = "h-11 sm:h-8";
const ICON_BTN = "inline-flex items-center justify-center w-11 h-11 sm:w-8 sm:h-8 rounded-full text-muted hover:text-ink hover:bg-ink/[0.06] transition-colors duration-200";

/* ── Blocos locais de layout ── */
function SectionHead({ title, action }: { title: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 mb-3 pb-2 border-b border-line">
      <h2 className="font-display font-semibold text-base tracking-[-0.01em] text-ink">{title}</h2>
      {action}
    </div>
  );
}

function LinkButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1 min-h-11 sm:min-h-0 text-sm font-semibold text-ink underline decoration-signal decoration-2 underline-offset-4"
    >
      {children}
    </button>
  );
}

function RowList({ children }: { children: React.ReactNode }) {
  return <div className="bg-surface border border-line rounded-lg overflow-hidden divide-y divide-line">{children}</div>;
}

function Row({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 hover:bg-ink/[0.04] transition-colors duration-200">{children}</div>;
}

/* ── Modal de recusa de publicação ── */
function RejectModal({
  pubId,
  onConfirm,
  onCancel,
}: {
  pubId: string;
  onConfirm: (id: string, reason?: string) => void;
  onCancel: () => void;
}) {
  const [reason, setReason] = useState("");
  return (
    <Modal
      open
      onClose={onCancel}
      label="CONFIRMAÇÃO"
      title="Recusar publicação"
      footer={
        <>
          <Button variant="secondary" onClick={onCancel}>Cancelar</Button>
          <Button variant="danger" onClick={() => onConfirm(pubId, reason || undefined)}>Confirmar recusa</Button>
        </>
      }
    >
      <p className="text-sm text-muted mb-4">Informe o motivo (opcional). O autor será notificado.</p>
      <Textarea
        id="reject-pub-reason"
        label="Motivo"
        className="min-h-[80px]"
        placeholder="Ex: falta de referências, conteúdo incompleto..."
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        autoFocus
      />
    </Modal>
  );
}

function RejectRequestConfirmModal({
  name,
  projectTitle,
  onConfirm,
  onCancel,
}: {
  name: string;
  projectTitle: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal
      open
      onClose={onCancel}
      label="CONFIRMAÇÃO"
      title="Confirmar recusa"
      footer={
        <>
          <Button variant="secondary" onClick={onCancel}>Cancelar</Button>
          <Button variant="danger" onClick={onConfirm}>Confirmar recusa</Button>
        </>
      }
    >
      <p className="text-sm text-muted">
        {name} já foi recusado 2 vezes em &quot;{projectTitle}&quot;. Se você confirmar agora, essa pessoa ficará proibida de enviar novas solicitações para este projeto.
      </p>
    </Modal>
  );
}

function DeleteProjectModal({
  title,
  onConfirm,
  onCancel,
}: {
  title: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal
      open
      onClose={onCancel}
      label="CONFIRMAÇÃO"
      title="Excluir este projeto?"
      footer={
        <>
          <Button variant="secondary" onClick={onCancel}>Cancelar</Button>
          <Button variant="danger" onClick={onConfirm}>Excluir</Button>
        </>
      }
    >
      <p className="text-sm text-muted">&quot;{title}&quot; será removido permanentemente.</p>
    </Modal>
  );
}

/* ── Publicações pendentes por projeto ── */
function PendingPublicationsSection({
  projectId, projectTitle, onApprove, onRequestReject, processingPubId, isAnyProcessing,
}: {
  projectId: string;
  projectTitle: string;
  onApprove: (id: string) => void;
  onRequestReject: (id: string) => void;
  processingPubId: string | null;
  isAnyProcessing: boolean;
}) {
  const { data: pubs = [] } = usePendingPublicationsHook(projectId);
  if (pubs.length === 0) return null;
  return (
    <div className="mb-4">
      <p className="label-mono text-muted mb-2">Publicações pendentes · {projectTitle}</p>
      <RowList>
        {pubs.map((pub: any) => {
          const isProcessing = processingPubId === pub.id;
          return (
            <Row key={pub.id}>
              <div className="flex-1 min-w-0">
                <Link
                  href={`/publicacoes/${pub.id}`}
                  className="text-sm font-semibold text-ink hover:underline decoration-signal underline-offset-4 truncate block"
                >
                  {pub.title}
                </Link>
                <p className="font-mono text-xs text-muted mt-0.5">
                  {pub.authors?.map((a: any) => a.name).join(", ") || pub.user?.name || "Sem autor"} · {pub.year}
                </p>
              </div>
              <div className="flex gap-2 shrink-0">
                <Button size="sm" variant="success" className={ROW_BTN} loading={isProcessing} disabled={isAnyProcessing} onClick={() => onApprove(pub.id)}>
                  <Check size={13} /> Aprovar
                </Button>
                <Button size="sm" variant="secondary" className={`${ROW_BTN} text-bad`} loading={isProcessing} disabled={isAnyProcessing} onClick={() => onRequestReject(pub.id)}>
                  <XCircle size={13} /> Recusar
                </Button>
              </div>
            </Row>
          );
        })}
      </RowList>
    </div>
  );
}

/* ── Linha de solicitação de entrada pendente ── */
function PendingRequestRow({
  req, processing, anyProcessing, onApprove, onReject, withMessage,
}: {
  req: any;
  processing: boolean;
  anyProcessing: boolean;
  onApprove: () => void;
  onReject: () => void;
  withMessage?: boolean;
}) {
  return (
    <div className="p-3 hover:bg-ink/[0.04] transition-colors duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <Avatar name={req.user?.name ?? "?"} size="md" src={req.user?.avatar} />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-ink truncate">{req.user?.name}</p>
            <p className="text-xs text-muted truncate">{req.project?.title}</p>
          </div>
          <Badge variant="warning">Pendente</Badge>
        </div>
        <div className="flex gap-2 shrink-0">
          <Button size="sm" variant="success" className={ROW_BTN} loading={processing} disabled={anyProcessing} onClick={onApprove}>
            <CheckCircle2 size={13} /> Aprovar
          </Button>
          <Button size="sm" variant="secondary" className={`${ROW_BTN} text-bad`} loading={processing} disabled={anyProcessing} onClick={onReject}>
            <XCircle size={13} /> Rejeitar
          </Button>
        </div>
      </div>
      {withMessage && req.message && (
        <p className="text-sm text-muted bg-sunken rounded p-2 mt-3 italic line-clamp-3">
          &quot;{req.message}&quot;
        </p>
      )}
    </div>
  );
}

/* ── Linha de sugestão do professor ── */
function parseSuggestion(notif: any) {
  const pubId      = notif.message?.match(/\[pubId:([^\]]+)\]/)?.[1];
  const pubTitle   = notif.message?.match(/publicação "([^"]+)"/)?.[1] ?? "Publicação";
  const colonIdx   = notif.message?.indexOf('": ');
  const rawSugg    = colonIdx > 0 ? notif.message.slice(colonIdx + 3).replace(/\s*\[pubId:[^\]]+\]/, "").replace(/\.\.\.$/, "").trim() : "";
  return { pubId, pubTitle, rawSugg };
}

function DashboardContent({ initialTab }: { initialTab: string }) {
  const [tab, setTab] = useState<Tab>(TAB_KEYS.includes(initialTab as Tab) ? (initialTab as Tab) : "overview");
  const { user, isAuthenticated, isLoading: authLoading, updateProfile } = useAuth();
  const router = useRouter();

  const [rejectTarget, setRejectTarget] = useState<string | null>(null);
  const [rejectRequestTarget, setRejectRequestTarget] = useState<{ id: string; name: string; projectTitle: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; title: string } | null>(null);
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError,   setProfileError]   = useState("");
  const [profileForm, setProfileForm] = useState({
    name: "", department: "", institution: "", avatar: "", bio: "", linkedin: "",
  });

  // Rastreia qual solicitação de membro está sendo processada
  const [processingReqId, setProcessingReqId] = useState<string | null>(null);

  // Rastreia qual publicação está sendo aprovada ou recusada
  const [processingPubId, setProcessingPubId] = useState<string | null>(null);

  const { data: overview, isLoading: overviewLoading } = useDashboardOverview();
  const { data: notifSummary } = useNotificationSummary(isAuthenticated);

  const stats         = overview?.stats;
  const myProjects    = (overview?.projects       ?? []).map(adaptProject);
  const myRequests    = (overview?.requests        ?? []).map(adaptRequest);
  const pendingReqs   = (overview?.pendingRequests ?? []).map(adaptRequest);
  const subscriptions = overview?.subscriptions ?? [];

  const reviewMut     = useReviewRequest();
  const cancelMut     = useCancelRequest();
  const deleteMut     = useDeleteProject();
  const approvePubMut = useApprovePublication();
  const rejectPubMut  = useRejectPublication();
  const markReadMut   = useMarkNotificationRead();

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.push("/auth/login");
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    if (user) setProfileForm({
      name:        user.name                 ?? "",
      department:  (user as any).department  ?? "",
      institution: (user as any).institution ?? "",
      avatar:      (user as any).avatar      ?? "",
      bio:         (user as any).bio         ?? "",
      linkedin:    (user as any).linkedin    ?? "",
    });
  }, [user]);

  // Limpa o processingReqId quando a mutation terminar (sucesso ou erro)
  useEffect(() => {
    if (!reviewMut.isPending) setProcessingReqId(null);
  }, [reviewMut.isPending]);

  // Limpa o processingPubId quando as mutations de publicação terminarem
  useEffect(() => {
    if (!approvePubMut.isPending && !rejectPubMut.isPending) setProcessingPubId(null);
  }, [approvePubMut.isPending, rejectPubMut.isPending]);

  if (authLoading || !user) return (
    <div aria-busy="true" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      <span className="sr-only">Carregando…</span>
      <Skeleton className="h-10 w-64 mb-3" />
      <Skeleton className="h-4 w-80 mb-8" />
      <Skeleton className="h-24 w-full mb-6" />
      <Skeleton className="h-64 w-full" />
    </div>
  );

  const handleSaveProfile = async () => {
    try {
      setProfileError("");
      setProfileLoading(true);
      await updateProfile({
        name:        profileForm.name        || undefined,
        department:  profileForm.department  || undefined,
        institution: profileForm.institution || undefined,
        avatar:      profileForm.avatar      || undefined,
        bio:         profileForm.bio         || undefined,
        linkedin:    profileForm.linkedin    || undefined,
      });
      setEditingProfile(false);
      toast.success("Perfil atualizado com sucesso!");
    } catch (err: any) {
      const msg = getErrorMessage(err, "Erro ao salvar perfil.");
      setProfileError(msg);
      toast.error("Erro ao salvar perfil", { description: msg });
    } finally {
      setProfileLoading(false);
    }
  };

  // Função centralizada para revisar solicitações — rastreia o ID sendo processado
  const handleReview = (id: string, status: "APPROVED" | "REJECTED") => {
    setProcessingReqId(id);
    reviewMut.mutateAsync({ id, status })
      .then(() => {
        toast.success(status === "APPROVED" ? "Solicitação aprovada!" : "Solicitação rejeitada.");
      })
      .catch((err) => {
        toast.error("Erro ao processar solicitação", { description: getErrorMessage(err) });
      });
  };

  const handleRequestReject = (req: any) => {
    const rejectionCount = req.rejectionCount ?? 0;
    if (rejectionCount >= 2) {
      setRejectRequestTarget({
        id: req.id,
        name: req.user?.name ?? "Essa pessoa",
        projectTitle: req.project?.title ?? "este projeto",
      });
      return;
    }

    handleReview(req.id, "REJECTED");
  };

  // Funções centralizadas para aprovar/recusar publicações — rastreiam o ID sendo processado
  const handleApprovePub = (id: string) => {
    setProcessingPubId(id);
    approvePubMut.mutateAsync(id)
      .then(() => toast.success("Publicação aprovada e publicada!"))
      .catch((err) => toast.error("Erro ao aprovar publicação", { description: getErrorMessage(err) }));
  };

  const handleRejectPub = (id: string, reason?: string) => {
    setProcessingPubId(id);
    rejectPubMut.mutateAsync({ id, reason })
      .then(() => toast.success("Publicação recusada. O autor será notificado."))
      .catch((err) => toast.error("Erro ao recusar publicação", { description: getErrorMessage(err) }));
  };

  const handleDeleteProject = (id: string) => {
    toast.promise(deleteMut.mutateAsync(id), {
      loading: "Excluindo projeto...",
      success: "Projeto excluído com sucesso.",
      error: (err) => getErrorMessage(err, "Não foi possível excluir o projeto."),
    });
  };

  const ownedProjects  = myProjects.filter((p: any) => p.isOwner);
  const isProfessor    = user?.role === "professor";
  const suggestionNotifs = (notifSummary?.systemNotifications ?? []).filter(
    (n: any) => n.type === "PUBLICATION_SUGGESTION" && !n.read
  );
  const memberProjects = myProjects.filter((p: any) => !p.isOwner);
  const mySentPending  = isProfessor ? [] : myRequests.filter((r: any) => r.status === "pending");
  const pendingCount   = pendingReqs.length + mySentPending.length;
  const anyReqProcessing = processingReqId !== null;
  const firstName = user.name.split(" ")[0];

  const TABS = [
    { key: "overview" as Tab,      label: "Visão Geral" },
    { key: "projects" as Tab,      label: "Projetos" },
    { key: "requests" as Tab,      label: "Solicitações", count: pendingCount },
    { key: "subscriptions" as Tab, label: "Acompanhando" },
  ];

  const statCells = [
    ...(isProfessor ? [{ label: "Projetos criados", value: stats?.ownedCount ?? 0 }] : []),
    { label: "Sou membro",   value: stats?.memberCount     ?? 0 },
    { label: "Acompanhando", value: stats?.subsCount       ?? 0 },
    { label: "Solicitações", value: isProfessor ? (stats?.pendingRequests ?? 0) : mySentPending.length },
  ];

  const renderPendingRow = (req: any, withMessage?: boolean) => (
    <PendingRequestRow
      key={req.id}
      req={req}
      withMessage={withMessage}
      processing={processingReqId === req.id && reviewMut.isPending}
      anyProcessing={anyReqProcessing}
      onApprove={() => handleReview(req.id, "APPROVED")}
      onReject={() => handleRequestReject(req)}
    />
  );

  const exploreAction = (
    <Link href="/projetos"><Button variant="secondary" size="sm" className={ROW_BTN}>Explorar projetos</Button></Link>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">

      {/* ── Cabeçalho ── */}
      <PageHeader
        label="PAINEL"
        title={`Olá, ${firstName}`}
        description={
          <span className="flex flex-col gap-2">
            <span className="flex items-center gap-3 flex-wrap">
              <Avatar name={user.name} size="lg" src={(user as any).avatar || undefined} />
              <Badge variant={isProfessor ? "brand" : "neutral"}>{isProfessor ? "Professor" : "Aluno"}</Badge>
              <span className="font-mono text-xs text-muted break-all">
                {[(user as any).department, (user as any).institution, user.email].filter(Boolean).join(" · ")}
              </span>
            </span>
            {(user as any).bio && <span className="text-sm text-muted line-clamp-2">{(user as any).bio}</span>}
          </span>
        }
        actions={
          <>
            <Link
              href="/perfil"
              className="inline-flex items-center justify-center gap-2 h-11 sm:h-10 px-4 rounded bg-surface text-ink text-sm font-semibold ring-1 ring-inset ring-line-strong hover:bg-ink/[0.06] transition-colors duration-200"
            >
              <Settings size={16} /> Configurações
            </Link>
            {isProfessor && (
              <Link href="/projetos/novo">
                <Button><PlusCircle size={16} /> Criar projeto</Button>
              </Link>
            )}
          </>
        }
      />

      {/* ── Edição de perfil ── */}
      {editingProfile && (
        <section aria-labelledby="edit-profile-title" className="bg-surface border border-line rounded-lg p-4 sm:p-5 mb-8 animate-fade-up">
          <div className="flex items-center justify-between mb-4">
            <h2 id="edit-profile-title" className="font-display font-semibold text-lg text-ink">Editar perfil</h2>
            <button
              type="button"
              onClick={() => { setEditingProfile(false); setProfileError(""); }}
              aria-label="Cancelar edição do perfil"
              className={ICON_BTN}
            >
              <X size={16} />
            </button>
          </div>

          <div className="flex items-start gap-3 sm:gap-4 mb-4 p-3 bg-ink/[0.03] rounded-lg border border-line">
            <Avatar name={profileForm.name || user.name} size="lg" src={profileForm.avatar || undefined} />
            <div className="flex-1 min-w-0">
              <Input
                label="URL da foto de perfil"
                value={profileForm.avatar}
                onChange={e => setProfileForm(f => ({ ...f, avatar: e.target.value }))}
                placeholder="https://exemplo.com/sua-foto.jpg"
                hint="Cole a URL de uma imagem. Sugestão: use seu avatar do GitHub (https://github.com/seuusuario.png)."
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { label: "Nome completo",  key: "name",        placeholder: "Seu nome" },
              { label: "Departamento",   key: "department",  placeholder: "Ex: Engenharia de Computação" },
              { label: "Instituição",    key: "institution", placeholder: "Ex: UNICAMP" },
              { label: "LinkedIn (URL)", key: "linkedin",    placeholder: "https://linkedin.com/in/..." },
            ].map(({ label, key, placeholder }) => (
              <Input
                key={key}
                id={`profile-${key}`}
                label={label}
                value={(profileForm as any)[key]}
                onChange={e => setProfileForm(f => ({ ...f, [key]: e.target.value }))}
                placeholder={placeholder}
              />
            ))}
            <div className="col-span-1 sm:col-span-2">
              <Textarea
                id="profile-bio"
                label="Bio"
                rows={2}
                value={profileForm.bio}
                onChange={e => setProfileForm(f => ({ ...f, bio: e.target.value }))}
                placeholder="Uma breve descrição sobre você..."
              />
            </div>
          </div>

          {profileError && <p role="alert" className="text-sm text-bad mt-3">{profileError}</p>}

          <div className="flex justify-end gap-2 mt-4 pt-3 border-t border-line">
            <Button variant="secondary" onClick={() => { setEditingProfile(false); setProfileError(""); }}>
              Cancelar
            </Button>
            <Button loading={profileLoading} onClick={handleSaveProfile}>
              <Check size={14} /> Salvar
            </Button>
          </div>
        </section>
      )}

      {/* ── Métricas ── */}
      <dl className={`grid gap-px bg-line border-y border-line mb-10 ${isProfessor ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3"}`}>
        {statCells.map(({ label, value }, i) => (
          <div key={label} className={`bg-paper py-5 px-4 min-w-0 ${isProfessor ? "odd:pl-0 sm:[&:nth-child(3)]:pl-4" : "first:pl-0"}`}>
            <dt className="label-mono text-muted">{label}</dt>
            <dd className="mt-2">
              {overviewLoading ? (
                <Skeleton className="h-10 w-12" />
              ) : (
                <Reveal delay={i * 70}>
                  <span className="font-display font-semibold text-4xl sm:text-5xl tracking-[-0.04em] leading-none text-ink tabular-nums">{String(value)}</span>
                </Reveal>
              )}
            </dd>
          </div>
        ))}
      </dl>

      {/* ── Abas ── */}
      <Tabs items={TABS} value={tab} onChange={setTab} ariaLabel="Seções do painel" className="mb-6" />

      <div key={tab} role="tabpanel" aria-busy={overviewLoading || undefined} className="animate-fade-in">

        {/* ── VISÃO GERAL ── */}
        {tab === "overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <section>
              <SectionHead
                title={isProfessor ? "Meus projetos" : "Projetos que participo"}
                action={<LinkButton onClick={() => setTab("projects")}>Ver todos <ArrowRight size={13} /></LinkButton>}
              />
              {overviewLoading ? (
                <div className="flex flex-col gap-2">{[1, 2, 3].map(i => <Skeleton key={i} className="h-14" />)}</div>
              ) : (isProfessor ? myProjects : memberProjects).length === 0 ? (
                <EmptyState
                  icon={<FlaskConical size={20} />}
                  title={isProfessor ? "Você ainda não tem projetos." : "Você ainda não participa de nenhum projeto."}
                  action={<Link href="/projetos" className="text-sm font-semibold text-ink underline decoration-signal decoration-2 underline-offset-4">Explorar projetos →</Link>}
                />
              ) : (
                <div className="flex flex-col gap-1">
                  {(isProfessor ? myProjects : memberProjects).slice(0, 3).map((p: any) => (
                    <ProjectCard key={p.id} project={p} variant="compact" />
                  ))}
                </div>
              )}
            </section>

            <section>
              <SectionHead
                title="Solicitações pendentes"
                action={(pendingCount + suggestionNotifs.length) > 0
                  ? <LinkButton onClick={() => setTab("requests")}>Ver todas <ArrowRight size={13} /></LinkButton>
                  : undefined}
              />

              {/* Sugestões do professor (aluno) */}
              {!isProfessor && suggestionNotifs.length > 0 && (
                <div className="mb-4">
                  <RowList>
                    {suggestionNotifs.slice(0, 2).map((notif: any) => {
                      const { pubId, pubTitle } = parseSuggestion(notif);
                      return (
                        <Row key={notif.id}>
                          <NotifIcon type="PUBLICATION_SUGGESTION" className="hidden sm:flex" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-ink truncate">{pubTitle}</p>
                            <p className="label-mono text-muted">Sugestão do professor</p>
                          </div>
                          <div className="flex gap-2 shrink-0">
                            <Link
                              href={pubId ? `/publicacoes/${pubId}/editar` : "/publicacoes"}
                              onClick={() => markReadMut.mutate(notif.id)}
                              aria-label={`Revisar ${pubTitle}`}
                              title="Revisar"
                              className={`${ICON_BTN} bg-signal !text-on-signal hover:!bg-signal/90`}
                            >
                              <Pencil size={14} />
                            </Link>
                            <button
                              type="button"
                              onClick={() => markReadMut.mutate(notif.id)}
                              aria-label={`Limpar sugestão ${pubTitle}`}
                              title="Limpar"
                              className={ICON_BTN}
                            >
                              <X size={14} />
                            </button>
                          </div>
                        </Row>
                      );
                    })}
                  </RowList>
                </div>
              )}

              {/* Solicitações de entrada */}
              {pendingReqs.length > 0 && (
                <div className="mb-4">
                  <RowList>{pendingReqs.slice(0, 3).map((req: any) => renderPendingRow(req))}</RowList>
                </div>
              )}

              {/* Pedidos enviados pelo aluno aguardando resposta */}
              {mySentPending.length > 0 && (
                <div className="mb-4">
                  <RowList>
                    {mySentPending.slice(0, 3).map((req: any) => (
                      <Row key={req.id}>
                        <p className="flex-1 min-w-0 text-sm font-semibold text-ink truncate">{req.project?.title ?? "Projeto"}</p>
                        <Badge variant="warning">Aguardando</Badge>
                      </Row>
                    ))}
                  </RowList>
                </div>
              )}

              {/* Publicações pendentes de aprovação (professor) */}
              {isProfessor && ownedProjects.slice(0, 2).map((proj: any) => (
                <PendingPublicationsSection
                  key={proj.id}
                  projectId={proj.id}
                  projectTitle={proj.title}
                  onApprove={handleApprovePub}
                  onRequestReject={setRejectTarget}
                  processingPubId={processingPubId}
                  isAnyProcessing={processingPubId !== null}
                />
              ))}

              {pendingReqs.length === 0 && mySentPending.length === 0 && suggestionNotifs.length === 0 && !(isProfessor && ownedProjects.length > 0) && (
                <EmptyState icon={<Inbox size={20} />} title="Nenhuma solicitação pendente." />
              )}
            </section>
          </div>
        )}

        {/* ── PROJETOS ── */}
        {tab === "projects" && (
          <div>
            {ownedProjects.length > 0 && (
              <section className="mb-8">
                <SectionHead title="Projetos que criei" />
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {ownedProjects.map((p: any) => (
                    <div key={p.id} className="flex flex-col gap-1">
                      <div className="flex-1"><ProjectCard project={p} /></div>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ id: p.id, title: p.title })}
                          aria-label={`Excluir o projeto ${p.title}`}
                          className="inline-flex items-center gap-1.5 min-h-11 sm:min-h-8 px-2 rounded text-sm text-muted hover:text-bad hover:bg-bad-soft transition-colors"
                        >
                          <Trash2 size={14} /> Excluir
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {memberProjects.length > 0 && (
              <section>
                <SectionHead title="Projetos que participo" />
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {memberProjects.map((p: any) => <ProjectCard key={p.id} project={p} />)}
                </div>
              </section>
            )}

            {myProjects.length === 0 && (
              <EmptyState
                icon={<FlaskConical size={20} />}
                title="Você ainda não tem projetos."
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    {isProfessor && <Link href="/projetos/novo"><Button size="sm" className={ROW_BTN}><PlusCircle size={14} /> Criar projeto</Button></Link>}
                    {exploreAction}
                  </div>
                }
              />
            )}
          </div>
        )}

        {/* ── SOLICITAÇÕES ── */}
        {tab === "requests" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

            <div className="flex flex-col gap-6">
              <section>
                <SectionHead title="Solicitações pendentes" />
                {pendingReqs.length === 0 && suggestionNotifs.length === 0 && !(isProfessor && ownedProjects.length > 0) && (
                  <EmptyState icon={<Inbox size={20} />} title="Nenhuma solicitação pendente." />
                )}
                {pendingReqs.length > 0 && (
                  <RowList>{pendingReqs.map((req: any) => renderPendingRow(req, true))}</RowList>
                )}
              </section>

              {/* Publicações pendentes de aprovação (professor) */}
              {isProfessor && ownedProjects.map((proj: any) => (
                <PendingPublicationsSection
                  key={proj.id}
                  projectId={proj.id}
                  projectTitle={proj.title}
                  onApprove={handleApprovePub}
                  onRequestReject={setRejectTarget}
                  processingPubId={processingPubId}
                  isAnyProcessing={processingPubId !== null}
                />
              ))}

              {/* Sugestões recebidas (aluno) */}
              {!isProfessor && suggestionNotifs.length > 0 && (
                <section>
                  <SectionHead
                    title={<>Sugestões do Professor <Badge variant="warning" className="ml-2 align-middle">{suggestionNotifs.length}</Badge></>}
                  />
                  <RowList>
                    {suggestionNotifs.map((notif: any) => {
                      const { pubId, pubTitle, rawSugg } = parseSuggestion(notif);
                      return (
                        <div key={notif.id} className="p-3">
                          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold text-ink truncate">{pubTitle}</p>
                              <p className="font-mono text-xs text-muted">{new Date(notif.createdAt).toLocaleDateString("pt-BR")}</p>
                            </div>
                            <Badge variant="warning">Revisão</Badge>
                            <div className="flex gap-2 shrink-0">
                              <Link
                                href={pubId ? `/publicacoes/${pubId}/editar` : "/publicacoes"}
                                className="inline-flex items-center justify-center gap-1.5 h-11 sm:h-8 px-3 rounded bg-signal text-on-signal text-[13px] font-semibold hover:bg-signal/90 transition-colors"
                              >
                                <Pencil size={13} /> Revisar
                              </Link>
                              <Button size="sm" variant="secondary" className={ROW_BTN} onClick={() => markReadMut.mutate(notif.id)}>
                                <X size={13} /> Limpar
                              </Button>
                            </div>
                          </div>
                          {rawSugg && (
                            <p className="text-sm text-muted bg-sunken rounded p-2 mt-3 italic line-clamp-3">
                              &quot;{rawSugg}&quot;
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </RowList>
                </section>
              )}
            </div>

            {/* Coluna direita: minhas solicitações enviadas */}
            <section>
              <SectionHead title="Minhas solicitações enviadas" />
              {myRequests.length === 0 ? (
                <EmptyState
                  icon={<Inbox size={20} />}
                  title="Você ainda não solicitou entrar em nenhum grupo."
                  action={<Link href="/projetos" className="text-sm font-semibold text-ink underline decoration-signal decoration-2 underline-offset-4">Explorar projetos →</Link>}
                />
              ) : (
                <RowList>
                  {myRequests.map((req: any) => {
                    const s = REQ_STATUS[req.status] ?? REQ_STATUS.pending;
                    return (
                      <div key={req.id} className="flex items-center gap-3 p-3">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-ink truncate">{req.project?.title ?? "Projeto"}</p>
                          <p className="font-mono text-xs text-muted">{new Date(req.createdAt).toLocaleDateString("pt-BR")}</p>
                        </div>
                        <Badge variant={s.variant}>{s.label}</Badge>
                        {req.status === "pending" && (
                          <button
                            type="button"
                            onClick={() =>
                              toast.promise(cancelMut.mutateAsync(req.id), {
                                loading: "Cancelando...",
                                success: "Solicitação cancelada.",
                                error: "Erro ao cancelar solicitação.",
                              })
                            }
                            aria-label={`Cancelar solicitação para ${req.project?.title ?? "o projeto"}`}
                            title="Cancelar solicitação"
                            className={`${ICON_BTN} hover:!text-bad shrink-0`}
                          >
                            <XCircle size={16} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </RowList>
              )}
            </section>
          </div>
        )}

        {/* ── ACOMPANHANDO ── */}
        {tab === "subscriptions" && (
          <section>
            <SectionHead title="Projetos que acompanho" />
            {subscriptions.length === 0 ? (
              <EmptyState
                icon={<Bell size={20} />}
                title="Você não está acompanhando nenhum projeto ainda."
                description="Ao se inscrever em um projeto, você recebe as atualizações e postagens do grupo."
                action={exploreAction}
              />
            ) : (
              <RowList>
                {subscriptions.map((sub: any) => {
                  const p = sub.project;
                  if (!p) return null;
                  return (
                    <Link
                      key={sub.id}
                      href={`/projetos/${p.id}`}
                      className="group flex items-center gap-3 p-3 hover:bg-ink/[0.04] transition-colors duration-200"
                    >
                      <div className="w-9 h-9 rounded-full bg-ink/[0.06] text-muted group-hover:text-ink transition-colors flex items-center justify-center shrink-0">
                        <BookmarkCheck size={16} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-ink line-clamp-2 group-hover:underline decoration-signal underline-offset-4">{p.title}</p>
                        <p className="font-mono text-xs text-muted mt-0.5">
                          <Users size={11} aria-hidden="true" className="inline mr-1 -mt-0.5" />
                          {p._count?.members ?? p.members?.length ?? 0} membros
                          {" · "}{p._count?.posts ?? 0} posts
                        </p>
                      </div>
                      <ArrowRight size={16} aria-hidden="true" className="text-muted group-hover:text-ink group-hover:translate-x-0.5 transition-all duration-200 shrink-0" />
                    </Link>
                  );
                })}
              </RowList>
            )}
          </section>
        )}
      </div>

      {/* ── Modais ── */}
      {rejectTarget && (
        <RejectModal
          pubId={rejectTarget}
          onConfirm={(id, reason) => {
            handleRejectPub(id, reason);
            setRejectTarget(null);
          }}
          onCancel={() => setRejectTarget(null)}
        />
      )}
      {rejectRequestTarget && (
        <RejectRequestConfirmModal
          name={rejectRequestTarget.name}
          projectTitle={rejectRequestTarget.projectTitle}
          onConfirm={() => {
            handleReview(rejectRequestTarget.id, "REJECTED");
            setRejectRequestTarget(null);
          }}
          onCancel={() => setRejectRequestTarget(null)}
        />
      )}
      {deleteTarget && (
        <DeleteProjectModal
          title={deleteTarget.title}
          onConfirm={() => {
            handleDeleteProject(deleteTarget.id);
            setDeleteTarget(null);
          }}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}

function DashboardPageInner() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") ?? "overview";
  return <DashboardContent initialTab={initialTab} />;
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div aria-busy="true" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
          <span className="sr-only">Carregando…</span>
          <Skeleton className="h-10 w-64 mb-6" />
          <Skeleton className="h-64 w-full" />
        </div>
      }
    >
      <DashboardPageInner />
    </Suspense>
  );
}
