"use client";

import { useState, useEffect, useCallback } from "react";
import { getErrorMessage } from "@/lib/api/errors";
import { ImageUpload } from "@/components/ui/ImageUpload";
import NextImage from "next/image";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  ArrowLeft, Bell, BellOff, BookOpen, Calendar, CheckCircle2,
  ExternalLink, FileText, Image, LogOut, Mail, Pencil,
  Play, Send, Users, AlertCircle, Plus, Trash2, UserMinus, X,
  ClipboardList, CheckSquare, Square,
} from "lucide-react";
import {
  Badge, Avatar, Button, Skeleton, Card, AreaTag, DataList, EmptyState, PageHeader, Tag, Input, Textarea, Select,
} from "@/components/ui";
import { VacancyBar } from "@/components/ui/VacancyBar";
import { Modal } from "@/components/ui/Modal";
import { cn, AREA_LABELS, STATUS_LABELS, fmtPureDate, isPureDateOverdue, todayLocalISO } from "@/lib/utils";
import { RichContent } from "@/components/ui/RichContent";
import { z } from "zod";
import {
  useProject, useSubscriptionStatus, useSubscribe,
  useJoinRequest, useProjectPosts, useCreatePost, useUpdatePost, useDeletePost,
  useLeaveProject, useRemoveMember, useDeleteProject,
  useActivities, useCreateActivity, useToggleActivity, useDeleteActivity,
  useUpdateProject, useDashboardRequests, useCancelRequest,
} from "@/lib/hooks/useQueries";
import { memberRequestsApi } from "@/lib/api/axios";
import { useAuth } from "@/contexts/auth";
import { UserProfileModal } from "@/components/ui/UserProfileModal";
import { RichTextarea } from "@/components/ui/RichTextarea";

const joinSchema   = z.object({ message: z.string().trim().min(30, "Descreva sua motivação (mínimo de 30 caracteres).").max(500, "A mensagem deve ter no máximo 500 caracteres.") });
const postSchema   = z.object({
  title:   z.string().trim().min(5, "O título do tópico deve ter pelo menos 5 caracteres.").max(100, "O título do tópico deve ter no máximo 100 caracteres."),
  content: z.string().trim().min(20, "O conteúdo do tópico deve ter pelo menos 20 caracteres."),
});

type JoinForm = z.infer<typeof joinSchema>;
type PostForm = z.infer<typeof postSchema>;
type MediaItem = { type: string; url: string; title: string };
type Confirm =
  | { kind: "project" }
  | { kind: "post"; id: string }
  | { kind: "activity"; id: string }
  | { kind: "leave" }
  | { kind: "member"; id: string; name: string };

const STATUS_VARIANT: Record<string, "success"|"brand"|"neutral"|"warning"> = {
  open: "success", in_progress: "brand", completed: "neutral",
};
const MEDIA_ICON: Record<string, React.ElementType> = {
  IMAGE: Image, VIDEO: Play, ARTICLE_LINK: ExternalLink, DOCUMENT: FileText,
};
const MEDIA_OPTIONS = [
  { value: "IMAGE",        label: "Imagem" },
  { value: "VIDEO",        label: "Vídeo" },
  { value: "ARTICLE_LINK", label: "Link de artigo" },
  { value: "DOCUMENT",     label: "Documento" },
];

const SectionTitle = ({ children, icon }: { children: React.ReactNode; icon?: React.ReactNode }) => (
  <h2 className="font-display font-semibold text-xl tracking-[-0.02em] text-ink flex items-center gap-2">
    {icon}{children}
  </h2>
);

const ghostIconBtn = "inline-flex items-center justify-center w-11 h-11 sm:w-9 sm:h-9 rounded text-muted hover:text-ink hover:bg-sunken transition-colors flex-shrink-0";

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();

  // ── State ──
  const [showJoinForm,  setShowJoinForm]  = useState(false);
  const [showPostForm,  setShowPostForm]  = useState(false);
  const [joinError,     setJoinError]     = useState("");
  const [postError,     setPostError]     = useState("");
  const [joinDone,      setJoinDone]      = useState(false);
  const [postPage,      setPostPage]      = useState(1);
  const [postMedia,     setPostMedia]     = useState<MediaItem[]>([]);
  const [editingPost,   setEditingPost]   = useState<string | null>(null);
  const [editMedia,     setEditMedia]     = useState<MediaItem[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [showFinalizeModal, setShowFinalizeModal] = useState(false);
  const [finalizeCheck1,    setFinalizeCheck1]    = useState(false);
  const [finalizeCheck2,    setFinalizeCheck2]    = useState(false);
  const [finalizeCooldown,  setFinalizeCooldown]  = useState(0);
  const [confirm, setConfirm] = useState<Confirm | null>(null);

  // ── Activity state ──
  const [showActivityForm, setShowActivityForm] = useState(false);
  const [activityForm, setActivityForm] = useState({ title: "", description: "", dueDate: "", responsibleIds: [] as string[] });
  const [activityError, setActivityError] = useState("");

  // ── Cooldown timer (antes de qualquer return condicional) ──
  useEffect(() => {
    if (!showFinalizeModal) { setFinalizeCooldown(0); setFinalizeCheck1(false); setFinalizeCheck2(false); return; }
    setFinalizeCooldown(3);
    const interval = setInterval(() => {
      setFinalizeCooldown((prev) => {
        if (prev <= 1) { clearInterval(interval); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [showFinalizeModal]);

  // ── Queries ──
  const { data: project, isLoading, refetch } = useProject(id);
  const { data: subStatus }          = useSubscriptionStatus(id, isAuthenticated);
  const { data: postsData }          = useProjectPosts(id, postPage);
  const { data: activities = [] }    = useActivities(id);
  const { data: myRequests = [] }    = useDashboardRequests();

  // ── Mutations ──
  const subscribeMut      = useSubscribe();
  const joinMut           = useJoinRequest();
  const createPostMut     = useCreatePost();
  const updatePostMut     = useUpdatePost();
  const deletePostMut     = useDeletePost();
  const leaveMut          = useLeaveProject();
  const deleteProjectMut  = useDeleteProject();
  const removeMemberMut   = useRemoveMember();
  const finalizeMut       = useUpdateProject();
  const createActivityMut = useCreateActivity();
  const toggleActivityMut = useToggleActivity();
  const deleteActivityMut = useDeleteActivity();
  const cancelRequestMut  = useCancelRequest();

  const handleFinalize = useCallback(async () => {
    try {
      await finalizeMut.mutateAsync({ id, data: { status: "FINALIZADO" } });
      setShowFinalizeModal(false);
      toast.success("Projeto finalizado com sucesso.");
    } catch (err) {
      toast.error("Erro ao finalizar projeto.", { description: getErrorMessage(err) });
    }
  }, [finalizeMut, id]);

  const joinForm = useForm<JoinForm>({ resolver: zodResolver(joinSchema) });
  const postForm = useForm<PostForm>({ resolver: zodResolver(postSchema), defaultValues: { title: "", content: "" } });

  if (isLoading) return (
    <div aria-busy="true" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16">
      <span className="sr-only">Carregando…</span>
      <Skeleton className="h-5 w-32 mb-6" />
      <Skeleton className="h-10 w-2/3 mb-3" />
      <Skeleton className="h-4 w-full mb-2" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-8">
        <div className="lg:col-span-8 flex flex-col gap-4">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
        <Skeleton className="lg:col-span-4 h-72 w-full" />
      </div>
    </div>
  );
  if (!project) return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <EmptyState
        icon={<AlertCircle size={24} />}
        title="Projeto não encontrado"
        action={
          <div className="flex flex-wrap gap-2 justify-center">
            <Button variant="secondary" onClick={() => refetch()}>Tentar novamente</Button>
            <Link href="/projetos"><Button variant="secondary">Voltar</Button></Link>
          </div>
        }
      />
    </div>
  );

  const isOwner      = user?.id === project.ownerId;
  const isMember     = isOwner || project.members?.some((m: any) => m.id === user?.id);
  const subscribed   = subStatus?.subscribed ?? false;
  const isOpen            = project.status === "open";
  const isInProgress      = project.status === "in_progress";
  const isFull            = (project.enrolled ?? 0) >= (project.vacancies ?? 0);
  const isDeadlinePassed  = project.applicationDeadline ? new Date() > new Date(project.applicationDeadline) : false;
  const pendingRequest    = myRequests.find((r: any) => r.status === "pending" && (r.projectId === id || r.project?.id === id));
  const canJoin           = isAuthenticated && !isOwner && !isMember && !joinDone && !pendingRequest && (isOpen || isInProgress) && !isFull && !isDeadlinePassed;
  const canPost      = isAuthenticated && isMember;
  const posts        = postsData?.posts ?? [];
  const areaKeys: string[] = (project.areas?.length ? project.areas.map((a: string) => a.toLowerCase()) : [project.area]);
  const fmtDate = (d: string) => fmtPureDate(d);

  const handleSubscribe = () => {
    if (!isAuthenticated) return;
    toast.promise(subscribeMut.mutateAsync({ id, subscribed }), {
      loading: subscribed ? "Cancelando inscrição..." : "Inscrevendo-se...",
      success: subscribed ? "Você não acompanha mais este projeto." : "Agora você acompanha este projeto!",
      error: "Erro ao alterar inscrição."
    });
  };

  const handleJoin = async (data: JoinForm) => {
    try {
      setJoinError("");
      await joinMut.mutateAsync({ id, data: { message: data.message } });
      setJoinDone(true);
      setShowJoinForm(false);
      toast.success("Solicitação enviada!", { description: "O criador do projeto será notificado." });
    } catch (err: any) {
      const msg = (getErrorMessage(err, "")) as string;
      if (err?.response?.status === 429) {
        setJoinError(msg || "Você atingiu o limite de recusas para este projeto.");
        toast.error("Solicitação bloqueada", { description: msg || "Você atingiu o limite de recusas para este projeto." });
        return;
      }
      const isDuplicate = err?.response?.status === 409 || /já|already|duplicate|existente|pendente/i.test(msg);
      if (isDuplicate) {
        try {
          const { data: myReqs } = await memberRequestsApi.my();
          const oldReqs = (Array.isArray(myReqs) ? myReqs : []).filter((r: any) => r.projectId === id || r.project?.id === id);
          for (const req of oldReqs) await memberRequestsApi.cancel(req.id);
          await joinMut.mutateAsync({ id, data: { message: data.message } });
          setJoinDone(true);
          setShowJoinForm(false);
          toast.success("Solicitação reenviada!", { description: "Sua solicitação anterior foi substituída." });
          return;
        } catch { /* fallthrough */ }
      }
      setJoinError(msg || "Erro ao enviar solicitação.");
      toast.error("Falha ao entrar no grupo", { description: msg || "Tente novamente mais tarde." });
    }
  };

  const handlePost = async (data: PostForm) => {
    try {
      setPostError("");
      const media = postMedia.filter(m => m.url.trim()).map(m => ({ type: m.type || "ARTICLE_LINK", url: m.url, title: m.title || undefined }));
      await createPostMut.mutateAsync({ projectId: id, data: { title: data.title, content: data.content, media: media.length > 0 ? media : undefined } });
      setShowPostForm(false); setPostMedia([]); postForm.reset();
      // BUG-01: tópicos não passam por aprovação (o model Post não tem status); são publicados na hora.
      toast.success("Tópico publicado com sucesso!");
    } catch (err: any) {
      const msg = getErrorMessage(err, "Erro ao publicar.");
      setPostError(msg);
      toast.error("Erro ao publicar", { description: msg });
    }
  };

  const handleEditPost = async (postId: string, data: PostForm) => {
    try {
      setPostError("");
      const media = editMedia.filter(m => m.url.trim()).map(m => ({ type: m.type || "ARTICLE_LINK", url: m.url, title: m.title || undefined }));
      await updatePostMut.mutateAsync({ id: postId, data: { title: data.title, content: data.content, media: media.length > 0 ? media : undefined } });
      setEditingPost(null); setEditMedia([]);
      toast.success("Atualização salva!");
    } catch (err: any) {
      const msg = getErrorMessage(err, "Erro ao salvar.");
      setPostError(msg);
      toast.error("Erro ao salvar", { description: msg });
    }
  };

  const addMediaItem    = (setter: React.Dispatch<React.SetStateAction<MediaItem[]>>) => setter(prev => [...prev, { type: "IMAGE", url: "", title: "" }]);
  const updateMediaItem = (setter: React.Dispatch<React.SetStateAction<MediaItem[]>>, idx: number, field: keyof MediaItem, value: string) => setter(prev => prev.map((m, i) => i === idx ? { ...m, [field]: value } : m));
  const removeMediaItem = (setter: React.Dispatch<React.SetStateAction<MediaItem[]>>, idx: number) => setter(prev => prev.filter((_, i) => i !== idx));

  // Executa a ação confirmada no Modal (mesmas mutações e mensagens de antes).
  const runConfirm = () => {
    const c = confirm;
    if (!c) return;
    setConfirm(null);
    if (c.kind === "project") {
      toast.promise(deleteProjectMut.mutateAsync(id).then(() => router.push("/dashboard?tab=projects")), {
        loading: "Excluindo projeto...",
        success: "Projeto excluído com sucesso.",
        error: (err) => getErrorMessage(err, "Não foi possível excluir o projeto."),
      });
    } else if (c.kind === "post") {
      toast.promise(deletePostMut.mutateAsync(c.id), { loading: "Excluindo...", success: "Atualização excluída.", error: "Erro ao excluir." });
    } else if (c.kind === "activity") {
      toast.promise(deleteActivityMut.mutateAsync({ projectId: id, activityId: c.id }), { loading: "Excluindo...", success: "Atividade excluída.", error: "Erro ao excluir." });
    } else if (c.kind === "leave") {
      toast.promise(leaveMut.mutateAsync(id), { loading: "Saindo...", success: "Você saiu do projeto.", error: "Erro ao processar." });
    } else {
      toast.promise(removeMemberMut.mutateAsync({ projectId: id, userId: c.id }), { loading: "Removendo...", success: "Membro removido.", error: "Erro ao remover membro." });
    }
  };

  const confirmCopy = !confirm ? null : {
    project:  { title: "Excluir este projeto?", text: `"${project.title}" será removido permanentemente, com atualizações, atividades e publicações vinculadas.`, action: "Excluir" },
    post:     { title: "Excluir atualização?", text: "Esta ação não pode ser desfeita.", action: "Excluir" },
    activity: { title: "Excluir atividade?", text: "Esta ação não pode ser desfeita.", action: "Excluir" },
    leave:    { title: "Deseja sair do grupo?", text: "Você perderá acesso às atividades exclusivas e não será mais considerado um membro.", action: "Sair do grupo" },
    member:   { title: confirm.kind === "member" ? `Remover ${confirm.name} do projeto?` : "", text: "O membro perderá o acesso ao grupo.", action: "Remover" },
  }[confirm.kind];

  const renderMediaEditor = (
    items: MediaItem[],
    setter: React.Dispatch<React.SetStateAction<MediaItem[]>>,
    opts: { title: string; empty: string; upload: boolean },
  ) => (
    <div className="bg-sunken rounded p-3 border border-line">
      <div className="flex items-center justify-between gap-2 mb-2">
        <p className="label-mono text-muted">{opts.title}</p>
        <button type="button" onClick={() => addMediaItem(setter)} className="inline-flex items-center gap-1 min-h-11 sm:min-h-8 text-sm text-ink underline decoration-signal decoration-2 underline-offset-4"><Plus size={14} /> Adicionar mídia</button>
      </div>
      {items.length === 0 && <p className="text-xs text-muted">{opts.empty}</p>}
      {items.map((m, idx) => (
        <div key={idx} className="flex flex-col gap-2 mt-2 p-2 rounded bg-surface border border-line">
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-40 flex-shrink-0">
              <Select aria-label="Tipo de mídia" value={m.type} onChange={e => updateMediaItem(setter, idx, "type", e.target.value)} options={MEDIA_OPTIONS} />
            </div>
            <div className="flex-1 min-w-[8rem]">
              <Input aria-label="Título da mídia" placeholder="Título da mídia" value={m.title} onChange={e => updateMediaItem(setter, idx, "title", e.target.value)} />
            </div>
            <button type="button" onClick={() => removeMediaItem(setter, idx)} aria-label="Remover mídia" className={ghostIconBtn}><X size={14} /></button>
          </div>
          {opts.upload && m.type === "IMAGE" ? (
            <ImageUpload value={m.url} onChange={(url) => updateMediaItem(setter, idx, "url", url)} shape="square" previewSize={56} hint="" />
          ) : (
            <Input aria-label="URL da mídia" placeholder="URL da mídia (https://...)" value={m.url} onChange={e => updateMediaItem(setter, idx, "url", e.target.value)} />
          )}
        </div>
      ))}
    </div>
  );

  const infoItems = [
    { label: "Área", value: <span title={areaKeys.map(a => AREA_LABELS[a] || a).join(", ")}>{areaKeys.map(a => AREA_LABELS[a] || a).join(", ")}</span> },
    { label: "Status", value: <Badge variant={STATUS_VARIANT[project.status]}>{STATUS_LABELS[project.status]}</Badge> },
    ...(project.startDate ? [{ label: "Início", value: fmtDate(project.startDate) }] : []),
    ...(project.applicationDeadline ? [{ label: "Inscrições até", value: fmtDate(project.applicationDeadline) }] : []),
    { label: "Acompanhando", value: project.subscribersCount ?? 0 },
    ...(project.owner?.name ? [{ label: "Coordenador", value: project.owner.name }] : []),
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16">
      <UserProfileModal userId={selectedUserId} onClose={() => setSelectedUserId(null)} />

      {/* Modal de finalização */}
      <Modal
        open={showFinalizeModal}
        onClose={() => setShowFinalizeModal(false)}
        label="Confirmação"
        title="Finalizar projeto"
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowFinalizeModal(false)}>Cancelar</Button>
            <Button
              variant="danger"
              disabled={!finalizeCheck1 || !finalizeCheck2 || finalizeCooldown > 0 || finalizeMut.isPending}
              onClick={handleFinalize}
            >
              {finalizeMut.isPending ? "Finalizando..." : finalizeCooldown > 0 ? `Aguarde ${finalizeCooldown}s` : "Finalizar projeto"}
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted mb-5">Esta ação é irreversível. O projeto ficará fechado para novas solicitações.</p>
        <div className="flex flex-col gap-3">
          <label className="flex items-start gap-3 cursor-pointer min-h-11">
            <input type="checkbox" checked={finalizeCheck1} onChange={e => setFinalizeCheck1(e.target.checked)} className="mt-1 w-4 h-4 accent-signal" />
            <span className="text-sm text-ink">Entendo que o projeto ficará fechado para novas solicitações de entrada.</span>
          </label>
          <label className="flex items-start gap-3 cursor-pointer min-h-11">
            <input type="checkbox" checked={finalizeCheck2} onChange={e => setFinalizeCheck2(e.target.checked)} className="mt-1 w-4 h-4 accent-signal" />
            <span className="text-sm text-ink">Confirmo que todos os membros foram informados sobre o encerramento.</span>
          </label>
        </div>
      </Modal>

      {/* Modal de confirmação (exclusões, saída, remoção de membro) */}
      <Modal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        label="Confirmação"
        title={confirmCopy?.title ?? ""}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(null)}>Cancelar</Button>
            <Button variant="danger" onClick={runConfirm}>{confirmCopy?.action}</Button>
          </>
        }
      >
        <p className="text-sm text-muted">{confirmCopy?.text}</p>
      </Modal>

      <Link href="/projetos" className="inline-flex items-center gap-1.5 min-h-11 text-sm text-muted hover:text-ink mb-2 transition-colors">
        <ArrowLeft size={14} /> Todos os projetos
      </Link>

      <PageHeader
        label="Projeto"
        title={<span className="break-words">{project.title}</span>}
        actions={isOwner ? (
          <>
            {project.status !== "completed" && (
              <Button variant="secondary" onClick={() => setShowFinalizeModal(true)}>
                Finalizar projeto
              </Button>
            )}
            <Link href={`/projetos/${id}/editar`}>
              <Button variant="secondary"><Pencil size={14} /> Editar projeto</Button>
            </Link>
            {/* FEATURE-01: exclusão também aqui, ao lado de Editar (antes só existia um ícone oculto no Dashboard). */}
            <Button variant="secondary" className="text-bad" onClick={() => setConfirm({ kind: "project" })}>
              <Trash2 size={14} /> Excluir projeto
            </Button>
          </>
        ) : undefined}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* ── Main ── */}
        <div className="lg:col-span-8 flex flex-col gap-10 min-w-0">

          <section aria-label="Resumo do projeto">
            {project.coverImage && (
              <NextImage src={project.coverImage} alt={project.title} width={800} height={400} className="w-full h-48 sm:h-72 object-cover rounded-lg mb-6 border border-line" loading="lazy" />
            )}
            <div className="flex flex-wrap items-center gap-2 mb-4">
              {areaKeys.map((a) => <AreaTag key={a} area={a} />)}
              <Badge variant={STATUS_VARIANT[project.status]}>{STATUS_LABELS[project.status]}</Badge>
              <span className="label-mono text-muted sm:ml-auto">{project.subscribersCount ?? 0} inscritos acompanhando</span>
            </div>
            <p className="text-ink leading-relaxed max-w-[72ch] break-words whitespace-pre-line">{project.description}</p>
            {(project.tags ?? []).length > 0 && (
              <div className="flex flex-wrap gap-2 mt-4">
                {project.tags.map((t: string) => <Tag key={t}>#{t}</Tag>)}
              </div>
            )}
          </section>

          {/* ── Atividades ── */}
          {isMember && (
            <section>
              <div className="flex items-center justify-between gap-3 mb-4">
                <SectionTitle icon={<ClipboardList size={18} className="text-muted" />}>Atividades</SectionTitle>
                {isOwner && (
                  <Button size="sm" variant="secondary" onClick={() => setShowActivityForm(!showActivityForm)}>
                    <Plus size={14} /> Nova atividade
                  </Button>
                )}
              </div>

              {/* Formulário nova atividade */}
              {showActivityForm && isOwner && (
                <Card className="p-5 mb-4">
                  <h3 className="label-mono text-muted mb-4">Nova atividade</h3>
                  <div className="flex flex-col gap-3">
                    <Input
                      label="Título da atividade *"
                      placeholder="Título da atividade *"
                      value={activityForm.title}
                      onChange={e => setActivityForm({ ...activityForm, title: e.target.value })}
                    />
                    <Textarea
                      label="Descrição *"
                      placeholder="Descrição *"
                      rows={3}
                      value={activityForm.description}
                      onChange={e => setActivityForm({ ...activityForm, description: e.target.value })}
                    />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <Input
                        label="Data de término *"
                        type="date"
                        value={activityForm.dueDate}
                        min={todayLocalISO()}
                        onChange={e => setActivityForm({ ...activityForm, dueDate: e.target.value })}
                      />
                      <fieldset className="flex flex-col gap-1.5 md:col-span-2">
                        <legend className="text-sm font-medium text-ink mb-1.5">Responsáveis * <span className="font-normal text-muted">(selecione um ou mais)</span></legend>
                        <div className="flex flex-wrap gap-2">
                          {(project.members ?? []).map((m: any) => {
                            const selected = activityForm.responsibleIds.includes(m.id);
                            return (
                              <button
                                key={m.id}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => {
                                  const ids = activityForm.responsibleIds;
                                  setActivityForm({
                                    ...activityForm,
                                    responsibleIds: selected
                                      ? ids.filter(id => id !== m.id)
                                      : [...ids, m.id],
                                  });
                                }}
                                className={cn(
                                  "inline-flex items-center gap-1.5 h-11 sm:h-9 px-2.5 rounded border text-sm transition-colors",
                                  selected
                                    ? "bg-ink text-paper border-ink"
                                    : "bg-surface text-muted border-line hover:text-ink hover:border-line-strong"
                                )}
                              >
                                <Avatar name={m.name} size="sm" src={m.avatar} />
                                {m.name.split(" ")[0]}
                              </button>
                            );
                          })}
                        </div>
                        {activityForm.responsibleIds.length > 0 && (
                          <p className="text-xs text-muted">{activityForm.responsibleIds.length} responsável{activityForm.responsibleIds.length !== 1 ? "is" : ""} selecionado{activityForm.responsibleIds.length !== 1 ? "s" : ""}</p>
                        )}
                      </fieldset>
                    </div>
                    {activityError && <p role="alert" className="text-xs text-bad">{activityError}</p>}
                    <div className="flex gap-2 justify-end">
                      <Button type="button" variant="secondary" onClick={() => { setShowActivityForm(false); setActivityError(""); }}>Cancelar</Button>
                      <Button
                        type="button"
                        loading={createActivityMut.isPending}
                        onClick={async () => {
                          setActivityError("");
                          if (!activityForm.title || !activityForm.description || !activityForm.dueDate || activityForm.responsibleIds.length === 0) { setActivityError("Preencha todos os campos."); return; }
                          if (activityForm.dueDate < todayLocalISO()) { setActivityError("A data de término não pode ser no passado."); return; }
                          try {
                            await createActivityMut.mutateAsync({ projectId: id, data: activityForm });
                            setActivityForm({ title: "", description: "", dueDate: "", responsibleIds: [] });
                            setShowActivityForm(false);
                            toast.success("Atividade criada com sucesso!");
                          } catch (err) {
                            setActivityError(getErrorMessage(err, "Erro ao criar atividade."));
                            toast.error("Erro ao criar atividade.", { description: getErrorMessage(err) });
                          }
                        }}
                      >
                        Criar atividade
                      </Button>
                    </div>
                  </div>
                </Card>
              )}

              {/* Lista de atividades */}
              {activities.length === 0 ? (
                <Card className="p-8 text-center text-muted text-sm">Nenhuma atividade cadastrada.</Card>
              ) : (
                <ul className="flex flex-col gap-3">
                  {activities.map((act: any) => {
                    const isOverdue      = !act.done && isPureDateOverdue(act.dueDate);
                    const completedLate  = act.done && act.completedLate === true;
                    return (
                      <li
                        key={act.id}
                        className={cn(
                          "border rounded-lg p-4 flex items-start gap-2 transition-colors",
                          isOverdue ? "border-bad/40 bg-bad-soft" : "border-line bg-surface hover:border-line-strong/70",
                          act.done && "opacity-80",
                        )}
                      >
                        <button
                          type="button"
                          aria-label={act.done ? `Reabrir atividade ${act.title}` : `Concluir atividade ${act.title}`}
                          onClick={() =>
                            toast.promise(toggleActivityMut.mutateAsync({ projectId: id, activityId: act.id }), {
                              loading: act.done ? "Reabrindo atividade..." : "Concluindo atividade...",
                              success: act.done ? "Atividade reaberta!" : "Atividade finalizada!",
                              error: "Erro ao atualizar status."
                            })
                          }
                          className="-ml-2 -mt-1.5 inline-flex items-center justify-center w-11 h-11 flex-shrink-0 text-ink hover:bg-sunken rounded transition-colors"
                        >
                          {act.done ? <CheckSquare size={18} /> : <Square size={18} />}
                        </button>
                        <div className="flex-1 min-w-0">
                          <Link href={`/projetos/${id}/atividades/${act.id}`} className={cn(
                            "text-sm font-semibold hover:underline decoration-signal decoration-2 underline-offset-4",
                            act.done ? "line-through text-muted" : "text-ink",
                          )}>
                            {act.title}
                          </Link>
                          <p className="text-sm text-muted mt-0.5 leading-relaxed break-words">{act.description}</p>
                          <div className="flex items-center gap-3 mt-2 flex-wrap">
                            <div className="flex items-center gap-1">
                              {(act.responsibles ?? []).slice(0, 3).map((r: any) => (
                                <Avatar key={r.id} name={r.name ?? "?"} size="sm" src={r.avatar} />
                              ))}
                              {(act.responsibles ?? []).length > 0 && (
                                <span className="text-xs text-muted ml-1">
                                  {(act.responsibles as any[])[0]?.name?.split(" ")[0]}
                                  {(act.responsibles ?? []).length > 1 && ` +${(act.responsibles ?? []).length - 1}`}
                                </span>
                              )}
                            </div>
                            <span className={cn("text-xs flex items-center gap-1", isOverdue ? "text-bad font-semibold" : "text-muted")}>
                              <Calendar size={12} />
                              {fmtPureDate(act.dueDate)}
                            </span>
                            {isOverdue && <Badge variant="danger">Atrasada</Badge>}
                            {act.done && !completedLate && <Badge variant="success">Concluída</Badge>}
                            {completedLate && <Badge variant="warning">Concluída com atraso</Badge>}
                          </div>
                        </div>
                        {isOwner && (
                          <button
                            type="button"
                            aria-label={`Excluir atividade ${act.title}`}
                            onClick={() => setConfirm({ kind: "activity", id: act.id })}
                            className={cn(ghostIconBtn, "-mr-2 -mt-1.5 hover:text-bad")}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          )}

          {/* ── Posts ── */}
          <section>
            <div className="flex items-center justify-between gap-3 mb-4">
              <SectionTitle>Atualizações do projeto</SectionTitle>
              {canPost && (
                <Button size="sm" onClick={() => setShowPostForm(!showPostForm)}>
                  <Plus size={14} /> Novo Tópico
                </Button>
              )}
            </div>

            {showPostForm && (
              <form onSubmit={postForm.handleSubmit(handlePost)} className="bg-surface border border-line-strong rounded-lg p-5 mb-6 animate-fade-in">
                <h3 className="label-mono text-muted mb-4">Publicar atualização</h3>
                {postError && <div role="alert" className="flex items-center gap-2 p-3 mb-3 rounded bg-bad-soft text-bad text-xs"><AlertCircle size={13} /> {postError}</div>}
                <div className="flex flex-col gap-3">
                  <Input
                    label="Título da atualização *"
                    placeholder="Título da atualização *"
                    error={postForm.formState.errors.title?.message}
                    {...postForm.register("title")}
                  />
                  <RichTextarea
                    rows={4}
                    placeholder="Descreva o progresso, conquistas ou novidades do projeto..."
                    value={postForm.watch("content") ?? ""}
                    onChange={(v) => postForm.setValue("content", v, { shouldValidate: true })}
                  />
                  {/* Sem esta linha o erro do conteúdo ficava invisível e "Publicar" parecia não fazer nada. */}
                  {postForm.formState.errors.content && <p role="alert" className="text-xs text-bad -mt-2">{postForm.formState.errors.content.message}</p>}
                  {renderMediaEditor(postMedia, setPostMedia, { title: "Mídias (imagem, vídeo, artigo, documento)", empty: "Nenhuma mídia adicionada.", upload: true })}
                  <div className="flex gap-2 justify-end">
                    <Button type="button" variant="secondary" onClick={() => { setShowPostForm(false); setPostMedia([]); }}>Cancelar</Button>
                    <Button type="submit" loading={createPostMut.isPending}><Send size={14} /> Publicar</Button>
                  </div>
                </div>
              </form>
            )}

            {posts.length === 0 ? (
              <Card className="p-8 text-center text-muted text-sm">Nenhuma atualização publicada ainda.</Card>
            ) : (
              <div className="relative flex flex-col gap-6 pl-6 sm:pl-8">
                <span aria-hidden="true" className="absolute left-0 top-3 bottom-3 w-px bg-line" />
                {posts.map((post: any) => {
                  const canEditPost = user?.id === post.authorId || isOwner;
                  const isEditing = editingPost === post.id;
                  return (
                    <article key={post.id} className="relative bg-surface border border-line rounded-lg p-5">
                      <span aria-hidden="true" className="absolute -left-[27px] sm:-left-[35px] top-6 w-[7px] h-[7px] rounded-full bg-signal ring-4 ring-paper" />
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <Avatar name={post.author?.name ?? "?"} size="sm" src={post.author?.avatar} />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-ink truncate">{post.author?.name}</p>
                            <p className="label-mono text-muted">{new Date(post.createdAt).toLocaleDateString("pt-BR", { day:"2-digit", month:"long", year:"numeric" })}</p>
                          </div>
                        </div>
                        {canEditPost && !isEditing && (
                          <div className="flex items-center">
                            <button type="button" aria-label="Editar atualização" onClick={() => { setEditingPost(post.id); setEditMedia((post.media ?? []).map((m: any) => ({ type: m.type ?? "IMAGE", url: m.url ?? "", title: m.title ?? "" }))); postForm.setValue("title", post.title); postForm.setValue("content", post.content); }} className={ghostIconBtn}><Pencil size={14} /></button>
                            <button type="button" aria-label="Excluir atualização" onClick={() => setConfirm({ kind: "post", id: post.id })} className={cn(ghostIconBtn, "hover:text-bad")}><Trash2 size={14} /></button>
                          </div>
                        )}
                      </div>
                      {isEditing ? (
                        <form onSubmit={postForm.handleSubmit((data) => handleEditPost(post.id, data))} className="flex flex-col gap-3">
                          {postError && <div role="alert" className="flex items-center gap-2 p-3 rounded bg-bad-soft text-bad text-xs"><AlertCircle size={13} /> {postError}</div>}
                          <Input aria-label="Título" placeholder="Título" error={postForm.formState.errors.title?.message} {...postForm.register("title")} />
                          <RichTextarea
                            rows={4}
                            value={postForm.watch("content") ?? ""}
                            onChange={(v) => postForm.setValue("content", v, { shouldValidate: true })}
                          />
                          {postForm.formState.errors.content && <p role="alert" className="text-xs text-bad -mt-2">{postForm.formState.errors.content.message}</p>}
                          {renderMediaEditor(editMedia, setEditMedia, { title: "Mídias", empty: "Nenhuma mídia.", upload: false })}
                          <div className="flex gap-2 justify-end">
                            <Button type="button" variant="secondary" onClick={() => { setEditingPost(null); setEditMedia([]); postForm.reset(); }}>Cancelar</Button>
                            <Button type="submit" loading={updatePostMut.isPending}><Send size={14} /> Salvar</Button>
                          </div>
                        </form>
                      ) : (
                        <>
                          <h3 className="font-display font-semibold text-lg text-ink mb-2">{post.title}</h3>
                          <RichContent text={post.content} className="text-sm text-ink leading-relaxed break-words max-w-[72ch]" />
                          {(post.media ?? []).length > 0 && (
                            <div className="mt-4 flex flex-col gap-2">
                              {post.media.map((m: any) => {
                                const MIcon = MEDIA_ICON[m.type] ?? FileText;
                                if (m.type === "IMAGE") return (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img key={m.id ?? m.url} src={m.url} alt={m.title ?? ""} className="max-w-full h-auto rounded block border border-line" loading="lazy" />
                                );
                                return (
                                  <a key={m.id ?? m.url} href={m.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 min-h-11 p-3 rounded bg-sunken border border-line hover:border-line-strong transition-colors text-sm">
                                    <MIcon size={14} className="text-muted flex-shrink-0" />
                                    <span className="flex-1 text-ink font-medium break-words min-w-0">{m.title ?? m.url}</span>
                                    <ExternalLink size={12} className="text-muted flex-shrink-0" />
                                  </a>
                                );
                              })}
                            </div>
                          )}
                        </>
                      )}
                    </article>
                  );
                })}
                {postsData?.totalPages > 1 && (
                  <div className="flex justify-center gap-2 mt-2">
                    <Button variant="secondary" size="sm" disabled={postPage <= 1} onClick={() => setPostPage(p => p - 1)}>Anterior</Button>
                    <span className="text-sm text-muted self-center">{postPage} / {postsData.totalPages}</span>
                    <Button variant="secondary" size="sm" disabled={postPage >= postsData.totalPages} onClick={() => setPostPage(p => p + 1)}>Próximo</Button>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Membros */}
          <section>
            <div className="mb-4">
              <SectionTitle>
                Grupo · {project.members?.length ?? 0} {project.members?.length === 1 ? "membro" : "membros"}
              </SectionTitle>
            </div>
            <Card className="p-4">
              <ul className="flex flex-col gap-2">
                {(project.members ?? []).slice(0, 6).map((m: any) => (
                  <li key={m.id} className="flex items-center gap-2">
                    <Link href={`/usuarios/${m.id}`} aria-label={`Perfil de ${m.name}`} className="flex-shrink-0"><Avatar name={m.name} size="sm" src={m.avatar} /></Link>
                    <div className="flex-1 min-w-0">
                      <Link href={`/usuarios/${m.id}`} className="text-sm font-semibold text-ink truncate hover:underline decoration-signal decoration-2 underline-offset-4 block">{m.name}</Link>
                      {m.department && <p className="text-xs text-muted truncate">{m.department}</p>}
                    </div>
                    {m.id === project.ownerId ? (
                      <Badge variant="brand">Criador</Badge>
                    ) : isOwner ? (
                      <button
                        type="button"
                        aria-label={`Remover ${m.name} do projeto`}
                        onClick={() => setConfirm({ kind: "member", id: m.id, name: m.name })}
                        className={cn(ghostIconBtn, "hover:text-bad")}
                      ><UserMinus size={14} /></button>
                    ) : null}
                  </li>
                ))}
                {(project.members?.length ?? 0) > 6 && <li className="text-xs text-muted text-center">+{project.members.length - 6} outros membros</li>}
              </ul>
            </Card>
          </section>

          {/* Criador */}
          {project.owner && (
            <section>
              <div className="mb-4"><SectionTitle>Criador do projeto</SectionTitle></div>
              <Card className="p-4">
                <div className="flex items-center gap-3">
                  <Avatar name={project.owner.name ?? "?"} size="lg" src={project.owner.avatar} />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink truncate">{project.owner.name}</p>
                    {project.owner.department && <p className="text-xs text-muted truncate">{project.owner.department}</p>}
                    {project.owner.institution && <p className="text-xs text-muted truncate">{project.owner.institution}</p>}
                  </div>
                </div>
                {project.owner.linkedin && <a href={project.owner.linkedin} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 min-h-11 sm:min-h-8 text-sm text-ink underline decoration-signal decoration-2 underline-offset-4"><ExternalLink size={12} /> Ver LinkedIn</a>}
              </Card>
            </section>
          )}

          {/* Detalhes técnicos */}
          {(project.tempo || project.custo > 0 || project.escopo || project.category) && (
            <section>
              <div className="mb-4"><SectionTitle>Detalhes técnicos</SectionTitle></div>
              <Card className="p-4">
                <div className="flex flex-col gap-2 text-sm">
                  {project.category && <div className="flex justify-between gap-4"><span className="text-muted">Categoria</span><span className="font-medium text-ink text-right">{project.categoryText || { MACRO_CAD: "Macro CAD", METROLOGIA: "Metrologia", OUTRO: "Outro" }[project.category as string] || project.category}</span></div>}
                  {project.tempo && <div className="flex justify-between gap-4"><span className="text-muted">Duração</span><span className="font-medium text-ink text-right">{project.tempo}</span></div>}
                  {project.custo > 0 && <div className="flex justify-between gap-4"><span className="text-muted">Custo previsto</span><span className="font-medium text-ink text-right">R$ {project.custo.toLocaleString("pt-BR")}</span></div>}
                  {project.escopo && <div className="pt-2 border-t border-line"><p className="text-muted mb-1">Escopo</p><p className="text-ink leading-relaxed text-sm max-w-[72ch] break-words whitespace-pre-line">{project.escopo}</p></div>}
                </div>
              </Card>
            </section>
          )}

          {/* Publicações */}
          {(project.publications ?? []).length > 0 && (
            <section>
              <div className="mb-4"><SectionTitle icon={<BookOpen size={18} className="text-muted" />}>Publicações</SectionTitle></div>
              <Card className="px-4">
                <ul>
                  {project.publications.map((p: any) => (
                    <li key={p.id} className="text-sm text-ink py-3 border-b border-line last:border-0">
                      {p.title} <span className="text-muted">· {p.year}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            </section>
          )}
        </div>

        {/* ── Painel lateral ── */}
        <aside className="order-first lg:order-none lg:col-span-4 flex flex-col gap-4 lg:sticky lg:top-20 lg:self-start">
          <Card className="p-4 flex flex-col gap-4 relative edge-light bg-sunken">
            <DataList items={infoItems} />
            <VacancyBar enrolled={project.enrolled ?? 0} vacancies={project.vacancies ?? 0} closed={!isOpen && !isInProgress} />

            <div className="flex flex-col gap-2">
              {isAuthenticated ? (
                <Button variant={subscribed ? "secondary" : "primary"} className="w-full" loading={subscribeMut.isPending} onClick={handleSubscribe}>
                  {subscribed ? <><BellOff size={15} /> Cancelar inscrição</> : <><Bell size={15} /> Acompanhar projeto</>}
                </Button>
              ) : (
                <Link href="/auth/login"><Button className="w-full"><Bell size={15} /> Acompanhar projeto</Button></Link>
              )}
              {joinDone || pendingRequest ? (
                <div role="status" className="flex items-center gap-2 p-3 rounded bg-ok-soft border border-ok/30 text-ok text-sm">
                  <CheckCircle2 size={15} /> <span className="flex-1">Solicitação enviada!</span>
                  {pendingRequest && (
                    <button
                      type="button"
                      disabled={cancelRequestMut.isPending}
                      onClick={() => toast.promise(cancelRequestMut.mutateAsync(pendingRequest.id).then(() => setJoinDone(false)), {
                        loading: "Cancelando...", success: "Solicitação cancelada.", error: "Erro ao cancelar solicitação.",
                      })}
                      className="min-h-11 sm:min-h-8 px-2 underline underline-offset-4 font-semibold"
                    >
                      Cancelar
                    </button>
                  )}
                </div>
              ) : isDeadlinePassed && !isMember && !isOwner ? (
                <div className="flex items-center gap-2 p-3 rounded bg-sunken border border-line text-muted text-sm">
                  <AlertCircle size={15} className="flex-shrink-0" /> Prazo de inscrições encerrado
                </div>
              ) : canJoin ? (
                <>
                  {!showJoinForm ? (
                    <Button variant="secondary" className="w-full" onClick={() => setShowJoinForm(true)}><Users size={15} /> Entrar no grupo</Button>
                  ) : (
                    <form onSubmit={joinForm.handleSubmit(handleJoin)} className="mt-1 flex flex-col gap-2">
                      {joinError && <p role="alert" className="text-xs text-bad">{joinError}</p>}
                      <Textarea
                        label="Por que quer participar?"
                        rows={3}
                        placeholder="Descreva sua motivação e como pode contribuir com o grupo..."
                        error={joinForm.formState.errors.message?.message}
                        {...joinForm.register("message")}
                      />
                      <div className="flex gap-2">
                        <Button type="button" variant="secondary" className="flex-1" onClick={() => setShowJoinForm(false)}>Cancelar</Button>
                        <Button type="submit" className="flex-1" loading={joinMut.isPending}>Enviar</Button>
                      </div>
                    </form>
                  )}
                </>
              ) : null}
              {isMember && !isOwner && (
                <Button variant="ghost" className="w-full text-bad hover:text-bad" loading={leaveMut.isPending} onClick={() => setConfirm({ kind: "leave" })}>
                  <LogOut size={15} /> Sair do grupo
                </Button>
              )}
            </div>
          </Card>

          {/* Contato */}
          {(project.contactEmail || project.contactInfo) && (
            <Card className="p-4 bg-ink/[0.03]">
              <p className="label-mono text-muted mb-3">Contato</p>
              {project.contactEmail && <a href={`mailto:${project.contactEmail}`} className="flex items-center gap-2 min-h-11 sm:min-h-8 text-sm text-ink underline decoration-signal decoration-2 underline-offset-4 break-all"><Mail size={14} className="flex-shrink-0 text-muted" /> {project.contactEmail}</a>}
              {project.contactInfo && <p className="text-sm text-muted leading-relaxed break-words">{project.contactInfo}</p>}
            </Card>
          )}
        </aside>
      </div>
    </div>
  );
}
