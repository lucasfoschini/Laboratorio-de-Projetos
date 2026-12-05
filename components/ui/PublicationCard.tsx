"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, FileText, Presentation, BookOpen, GraduationCap, Trash2, Pencil, Clock } from "lucide-react";
import { Badge, Avatar, Button, Tag } from "@/components/ui";
import { Modal } from "@/components/ui/Modal";
import { cn, TYPE_LABELS } from "@/lib/utils";
import { publicationsApi } from "@/lib/api/axios";
import { adaptPublication } from "@/lib/adapters";
import type { Publication } from "@/types";

const TYPE_ICON: Record<string, React.ReactNode> = {
  article:      <FileText size={14} />,
  report:       <BookOpen size={14} />,
  presentation: <Presentation size={14} />,
  thesis:       <GraduationCap size={14} />,
};

interface PublicationCardProps {
  publication: Publication;
  canDelete?: boolean;
  canEdit?: boolean;
  onDelete?: (id: string) => void;
  isDeleting?: boolean;
  /** Mostra o selo "Aguardando aprovação" no cabeçalho do cartão. */
  pending?: boolean;
}

export function PublicationCard({ publication, canDelete, canEdit, onDelete, isDeleting, pending }: PublicationCardProps) {
  const queryClient = useQueryClient();

  const handleMouseEnter = useCallback(() => {
    queryClient.prefetchQuery({
      queryKey: ["publication", publication.id],
      queryFn: async () => {
        const { data } = await publicationsApi.byId(publication.id);
        return adaptPublication(data);
      },
      staleTime: 1000 * 60 * 5,
    });
  }, [queryClient, publication.id]);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const authors = publication.authors.map((a) => a.name.split(" ").at(-1)).join(", ");

  return (
    <div className="relative h-full min-w-0" onMouseEnter={handleMouseEnter}>
      {(canEdit || (canDelete && onDelete)) && (
        <div className="absolute top-3 right-3 flex items-center gap-1 z-10">
          {canEdit && (
            <Link
              href={`/publicacoes/${publication.id}/editar`}
              onClick={(e) => e.stopPropagation()}
              aria-label="Editar publicação"
              title="Editar publicação"
              className="w-9 h-9 inline-flex items-center justify-center rounded text-muted hover:text-ink hover:bg-sunken transition-colors"
            >
              <Pencil size={15} />
            </Link>
          )}
          {canDelete && onDelete && (
            <button
              type="button"
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); setConfirmOpen(true); }}
              disabled={isDeleting}
              aria-label="Excluir publicação"
              title="Excluir publicação"
              className="w-9 h-9 inline-flex items-center justify-center rounded text-muted hover:text-bad hover:bg-bad-soft transition-colors disabled:opacity-50"
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>
      )}

      <Link href={`/publicacoes/${publication.id}`} className="block group h-full rounded-lg focus-visible:outline-offset-4">
        <article className="spotlight h-full flex flex-col bg-surface border border-line rounded-lg p-5 transition-[border-color,transform] duration-300 ease-out group-hover:border-line-strong/70 group-hover:-translate-y-0.5 motion-reduce:group-hover:translate-y-0">
          <div className={cn("flex flex-wrap items-center gap-x-2 gap-y-1.5 mb-4 label-mono text-muted", (canEdit || canDelete) && "pr-20")}>
            <span aria-hidden="true" className="inline-flex">{TYPE_ICON[publication.type]}</span>
            <span className="text-ink">{TYPE_LABELS[publication.type]}</span>
            <span aria-hidden="true" className="w-0.5 h-0.5 rounded-full bg-muted" />
            <span className="tabular-nums">{publication.year}</span>
            {pending && (
              <Badge variant="warning"><Clock size={11} /> Aguardando aprovação</Badge>
            )}
          </div>

          <h3 className="font-display font-semibold text-ink text-xl leading-snug tracking-[-0.02em] mb-2 line-clamp-2 break-words group-hover:underline underline-offset-4 decoration-signal decoration-2">
            {publication.title}
          </h3>

          <p className="text-sm text-muted leading-relaxed line-clamp-3 mb-4 break-words overflow-hidden whitespace-pre-line">
            {publication.abstract}
          </p>

          {publication.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-4">
              {publication.tags.slice(0, 4).map((tag) => <Tag key={tag}>#{tag}</Tag>)}
            </div>
          )}

          <div className="mt-auto pt-3 border-t border-line flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <div className="flex -space-x-1.5 shrink-0">
                {publication.authors.slice(0, 3).map((a) => (
                  <Avatar key={a.id} name={a.name} size="sm" src={(a as any).avatar} />
                ))}
              </div>
              <div className="min-w-0">
                <p className="text-xs text-ink truncate">{authors}</p>
                {publication.project && (
                  <p className="label-mono text-muted truncate">Projeto · {publication.project.title}</p>
                )}
              </div>
            </div>
            <ArrowRight size={16} aria-hidden="true" className="text-muted group-hover:text-ink group-hover:translate-x-0.5 transition shrink-0" />
          </div>
        </article>
      </Link>

      {canDelete && onDelete && (
        <Modal
          open={confirmOpen}
          onClose={() => setConfirmOpen(false)}
          label="Confirmação"
          title="Excluir publicação?"
          footer={
            <>
              <Button variant="secondary" onClick={() => setConfirmOpen(false)}>Cancelar</Button>
              <Button variant="danger" loading={isDeleting} onClick={() => { onDelete(publication.id); setConfirmOpen(false); }}>
                Excluir publicação
              </Button>
            </>
          }
        >
          <p className="text-sm text-muted">Esta ação não pode ser desfeita.</p>
        </Modal>
      )}
    </div>
  );
}
