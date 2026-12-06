"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Github, Linkedin, Globe, Mail, FileText, FlaskConical, UserX } from "lucide-react";
import { AreaTag, Badge, EmptyState, Skeleton, UserImg } from "@/components/ui";
import { useUserProfile } from "@/lib/hooks/useQueries";
import { cn } from "@/lib/utils";
import { Reveal } from "@/components/motion/Reveal";

const STATUS_MAP: Record<string, { label: string; variant: "success" | "brand" | "neutral" | "warning" }> = {
  open:         { label: "Vagas abertas", variant: "success" },
  in_progress:  { label: "Em andamento",  variant: "brand"   },
  completed:    { label: "Finalizado",    variant: "neutral" },
  closed:       { label: "Encerrado",     variant: "neutral" },
  ABERTO:       { label: "Vagas abertas", variant: "success" },
  EM_ANDAMENTO: { label: "Em andamento",  variant: "brand"   },
  FINALIZADO:   { label: "Finalizado",    variant: "neutral" },
};

function getStatus(status: string) {
  return STATUS_MAP[status] ?? STATUS_MAP[status?.toUpperCase()] ?? { label: status, variant: "neutral" as const };
}

const EXT_LINK = "inline-flex items-center gap-1.5 h-11 sm:h-8 px-3 rounded-full bg-ink/[0.03] text-ink text-[13px] font-semibold ring-1 ring-inset ring-line-strong hover:bg-ink/[0.08] transition-colors duration-200";

export default function UserProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { data: profile, isLoading, isError } = useUserProfile(id);

  const ownedProjects  = (profile?.ownedProjects  ?? []) as any[];
  const memberProjects = (profile?.memberProjects ?? []) as any[];
  const projects = [...ownedProjects, ...memberProjects].filter(
    (p, idx, self) => self.findIndex((x: any) => x.id === p.id) === idx
  );
  const publications = (profile?.publications ?? []) as any[];

  const initials    = profile?.name?.split(" ").slice(0, 2).map((n: string) => n[0]).join("").toUpperCase() ?? "?";
  const isProfessor = profile?.role === "PROFESSOR" || profile?.role === "professor";
  const roleLabel   = isProfessor ? "Professor" : "Aluno";
  const roleVariant = isProfessor ? "brand" : "neutral";

  if (isError) return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      <EmptyState
        icon={<UserX size={20} />}
        title="Usuário não encontrado."
        action={
          <Link href="/projetos" className="text-sm font-semibold text-ink underline decoration-signal decoration-2 underline-offset-4">
            ← Voltar aos projetos
          </Link>
        }
      />
    </div>
  );

  const stats = [
    { label: "Projetos criados", value: profile?._count?.ownedProjects ?? 0 },
    { label: "Participações",    value: profile?._count?.memberProjects ?? profile?._count?.memberOf ?? 0 },
    { label: "Publicações",      value: profile?._count?.publications ?? 0 },
    { label: "Membro desde",     value: profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString("pt-BR", { month: "short", year: "numeric" }) : "—" },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12" aria-busy={isLoading || undefined}>
      {isLoading && <span className="sr-only">Carregando…</span>}

      <Link href="/projetos" className="inline-flex items-center gap-1.5 min-h-11 sm:min-h-0 text-sm text-muted hover:text-ink mb-4 transition-colors">
        <ArrowLeft size={14} aria-hidden="true" /> Voltar
      </Link>

      {/* Cabeçalho do perfil */}
      <header className="flex flex-col sm:flex-row gap-6 pb-8 mb-8 border-b border-line">
        <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden bg-sunken ring-1 ring-line flex items-center justify-center shrink-0">
          {isLoading ? <Skeleton className="w-full h-full" /> : (
            <UserImg src={profile?.avatar} alt={profile?.name ?? ""} size={112} className="w-full h-full object-cover"
              fallback={<span aria-hidden="true" className="font-display font-bold text-3xl text-ink">{initials}</span>} />
          )}
        </div>

        <div className="min-w-0 flex-1">
          {isLoading ? (
            <div className="space-y-2"><Skeleton className="h-9 w-56" /><Skeleton className="h-4 w-64" /></div>
          ) : (
            <>
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="font-display font-semibold text-[34px] md:text-[56px] tracking-[-0.035em] leading-[1.05] text-sheen break-words">{profile?.name}</h1>
                <Badge variant={roleVariant}>{roleLabel}</Badge>
              </div>
              {(profile?.department || profile?.institution) && (
                <p className="label-mono text-muted mt-3">
                  {[profile?.department, profile?.institution].filter(Boolean).join(" · ")}
                </p>
              )}
              {profile?.bio && <p className="text-muted mt-3 max-w-2xl">{profile.bio}</p>}

              {(profile?.linkedin || profile?.github || profile?.website || profile?.email) && (
                <div className="flex items-center gap-2 flex-wrap mt-4">
                  {profile.linkedin && (
                    <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" className={EXT_LINK}>
                      <Linkedin size={13} aria-hidden="true" /> LinkedIn
                    </a>
                  )}
                  {profile.github && (
                    <a href={profile.github} target="_blank" rel="noopener noreferrer" className={EXT_LINK}>
                      <Github size={13} aria-hidden="true" /> GitHub
                    </a>
                  )}
                  {profile.website && (
                    <a href={profile.website} target="_blank" rel="noopener noreferrer" className={EXT_LINK}>
                      <Globe size={13} aria-hidden="true" /> Website
                    </a>
                  )}
                  {profile.email && (
                    <a href={`mailto:${profile.email}`} className={cn(EXT_LINK, "max-w-full min-w-0")}>
                      <Mail size={13} aria-hidden="true" className="shrink-0" /> <span className="truncate">{profile.email}</span>
                    </a>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </header>

      {/* Métricas */}
      <dl className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-line border-y border-line mb-10">
        {stats.map(({ label, value }, i) => (
          <div key={label} className="bg-paper py-5 px-4 odd:pl-0 sm:[&:nth-child(3)]:pl-4 min-w-0">
            <dt className="label-mono text-muted">{label}</dt>
            <dd className="mt-2">
              {isLoading ? <Skeleton className="h-10 w-14" /> : (
                <Reveal delay={i * 70}>
                  <span className={`font-display font-semibold tracking-[-0.04em] leading-none text-ink tabular-nums ${typeof value === "number" ? "text-4xl sm:text-5xl" : "text-2xl sm:text-3xl"}`}>{value}</span>
                </Reveal>
              )}
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

        {/* Projetos */}
        <section>
          <h2 className="font-display font-semibold text-base tracking-[-0.01em] text-ink mb-3 pb-2 border-b border-line">Projetos</h2>
          {isLoading ? (
            <div className="space-y-2">{[1, 2, 3].map(i => <Skeleton key={i} className="h-16" />)}</div>
          ) : projects.length > 0 ? (
            <div className="bg-surface border border-line rounded-lg overflow-hidden divide-y divide-line">
              {projects.slice(0, 4).map((p: any) => (
                <Link key={p.id} href={`/projetos/${p.id}`} className="group flex items-center gap-3 p-3 hover:bg-ink/[0.04] transition-colors duration-200">
                  <div className="w-9 h-9 rounded-full bg-ink/[0.06] text-muted group-hover:text-ink transition-colors flex items-center justify-center shrink-0">
                    <FlaskConical size={16} aria-hidden="true" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-ink truncate group-hover:underline decoration-signal underline-offset-4">{p.title}</p>
                    <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                      {(p.areas?.length ? p.areas : [p.area]).filter(Boolean).slice(0, 2).map((a: string) => (
                        <AreaTag key={a} area={a} />
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    {memberProjects.some((m: any) => m.id === p.id) && !ownedProjects.some((o: any) => o.id === p.id) && (
                      <Badge variant="neutral">Membro</Badge>
                    )}
                    <Badge variant={getStatus(p.status).variant}>{getStatus(p.status).label}</Badge>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState icon={<FlaskConical size={20} />} title="Nenhum projeto ainda." />
          )}
        </section>

        {/* Publicações */}
        <section>
          <h2 className="font-display font-semibold text-base tracking-[-0.01em] text-ink mb-3 pb-2 border-b border-line">Publicações</h2>
          {isLoading ? (
            <div className="space-y-2">{[1, 2, 3].map(i => <Skeleton key={i} className="h-16" />)}</div>
          ) : publications.length > 0 ? (
            <div className="bg-surface border border-line rounded-lg overflow-hidden divide-y divide-line">
              {publications.map((pub: any) => (
                <Link key={pub.id} href={`/publicacoes/${pub.id}`} className="group flex items-start gap-3 p-3 hover:bg-ink/[0.04] transition-colors duration-200">
                  <div className="w-9 h-9 rounded-full bg-ink/[0.06] text-muted group-hover:text-ink transition-colors flex items-center justify-center shrink-0">
                    <FileText size={16} aria-hidden="true" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-ink line-clamp-2 group-hover:underline decoration-signal underline-offset-4">{pub.title}</p>
                    <p className="font-mono text-xs text-muted mt-0.5">
                      {[pub.journal, pub.year].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState icon={<FileText size={20} />} title="Nenhuma publicação ainda." />
          )}
        </section>

      </div>
    </div>
  );
}
