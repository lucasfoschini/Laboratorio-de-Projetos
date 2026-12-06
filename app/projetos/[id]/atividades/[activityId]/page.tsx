"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckSquare, Square, Trash2 } from "lucide-react";
import { Button, Avatar, Skeleton, Badge, EmptyState, DataList } from "@/components/ui";
import { Modal } from "@/components/ui/Modal";
import { toast } from "sonner";
import { cn, fmtPureDate, isPureDateOverdue } from "@/lib/utils";
import { useActivity, useToggleActivity, useDeleteActivity } from "@/lib/hooks/useQueries";
import { useAuth } from "@/contexts/auth";

export default function AtividadeDetalhePage() {
  const { id: projectId, activityId } = useParams<{ id: string; activityId: string }>();
  const { user } = useAuth();
  const router = useRouter();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { data: activity, isLoading } = useActivity(projectId, activityId);
  const toggleMut = useToggleActivity();
  const deleteMut = useDeleteActivity();

  if (isLoading) return (
    <div aria-busy="true" className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      <span className="sr-only">Carregando…</span>
      <Skeleton className="h-5 w-32 mb-6" />
      <Skeleton className="h-8 w-2/3 mb-3" />
      <Skeleton className="h-4 w-full mb-2" />
      <Skeleton className="h-4 w-3/4" />
    </div>
  );

  if (!activity) return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <EmptyState
        icon={<Square size={24} />}
        title="Atividade não encontrada ou sem permissão."
        action={<Link href={`/projetos/${projectId}`}><Button variant="secondary">Voltar ao projeto</Button></Link>}
      />
    </div>
  );

  const isOwner       = user?.id === activity.project?.ownerId;
  const isResponsible  = (activity.responsibles ?? []).some((r: any) => r.id === user?.id);
  const isOverdue      = !activity.done && isPureDateOverdue(activity.dueDate);
  const completedLate  = activity.done && (activity as any).completedLate === true;
  const canToggle      = isOwner || isResponsible;

  const handleDelete = async () => {
    await deleteMut.mutateAsync({ projectId, activityId });
    setConfirmDelete(false);
    router.push(`/projetos/${projectId}`);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16">
      <Link
        href={`/projetos/${projectId}`}
        className="inline-flex items-center gap-1.5 min-h-11 text-sm text-muted hover:text-ink mb-4 transition-colors"
      >
        <ArrowLeft size={14} /> Voltar ao projeto
      </Link>

      <div className="flex flex-wrap items-center gap-2 mb-3">
        {activity.done && !completedLate ? (
          <Badge variant="success">Concluída</Badge>
        ) : completedLate ? (
          <Badge variant="warning">Concluída com atraso</Badge>
        ) : isOverdue ? (
          <Badge variant="danger">Atrasada</Badge>
        ) : (
          <Badge variant="brand">Em andamento</Badge>
        )}
        {activity.project?.title && <span className="label-mono text-muted">{activity.project.title}</span>}
      </div>

      <h1 className={cn(
        "font-display font-semibold text-[30px] md:text-[44px] leading-[1.05] tracking-[-0.035em] break-words mb-8",
        activity.done ? "line-through text-muted" : "text-sheen",
      )}>
        {activity.title}
      </h1>

      <DataList
        cols={3}
        className="mb-6"
        items={[
          {
            label: "Prazo",
            value: <span className={cn(isOverdue && "text-bad font-semibold")}>{fmtPureDate(activity.dueDate, { day: "2-digit", month: "long", year: "numeric" })}</span>,
          },
          { label: "Criada em", value: new Date((activity as any).createdAt).toLocaleDateString("pt-BR") },
          { label: "Responsáveis", value: (activity.responsibles ?? []).length },
        ]}
      />

      {(activity.responsibles ?? []).length > 0 && (
        <div className="mb-6">
          <p className="label-mono text-muted mb-2">Responsáveis</p>
          <ul className="flex flex-wrap gap-2">
            {(activity.responsibles ?? []).map((r: any) => (
              <li key={r.id} className="flex items-center gap-2 bg-ink/[0.03] border border-line rounded-full pl-1 pr-3 py-1">
                <Avatar name={r.name} size="sm" src={r.avatar} />
                <span className="text-sm text-ink">{r.name}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="label-mono text-muted mb-2 pt-6 border-t border-line">Descrição</p>
      <p className="text-ink leading-relaxed max-w-[72ch] break-words whitespace-pre-line mb-8">{activity.description}</p>

      <div className="flex flex-col sm:flex-row gap-3 pt-6 border-t border-line">
        {canToggle && (
          <Button
            variant={activity.done ? "secondary" : "primary"}
            loading={toggleMut.isPending}
            onClick={() => toast.promise(toggleMut.mutateAsync({ projectId, activityId }), {
              loading: activity.done ? "Reabrindo atividade..." : "Concluindo atividade...",
              success: activity.done ? "Atividade reaberta!" : "Atividade finalizada!",
              error: "Erro ao atualizar status.",
            })}
          >
            {activity.done
              ? <><Square size={16} /> Reabrir atividade</>
              : <><CheckSquare size={16} /> Marcar como concluída</>
            }
          </Button>
        )}
        {isOwner && (
          <Button variant="secondary" onClick={() => setConfirmDelete(true)} className="text-bad">
            <Trash2 size={15} /> Excluir
          </Button>
        )}
      </div>

      <Modal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        label="Confirmação"
        title="Excluir atividade?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmDelete(false)}>Cancelar</Button>
            <Button variant="danger" loading={deleteMut.isPending} onClick={handleDelete}>Excluir</Button>
          </>
        }
      >
        <p className="text-sm text-muted">Excluir a atividade &ldquo;{activity.title}&rdquo;?</p>
      </Modal>
    </div>
  );
}
