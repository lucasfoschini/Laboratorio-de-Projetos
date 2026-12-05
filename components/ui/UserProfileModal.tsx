"use client";

import { Mail, Building2, GraduationCap, Github, Linkedin, Phone } from "lucide-react";
import { useUserProfile } from "@/lib/hooks/useQueries";
import { Badge, DataList, Skeleton } from "@/components/ui";
import { Modal } from "@/components/ui/Modal";

interface UserProfileModalProps {
  userId: string | null;
  onClose: () => void;
}

const EXT_LINK = "inline-flex items-center gap-1.5 h-11 sm:h-8 px-3 rounded-full bg-ink/[0.03] text-ink text-[13px] font-semibold ring-1 ring-inset ring-line-strong hover:bg-ink/[0.08] transition-colors duration-200";

export function UserProfileModal({ userId, onClose }: UserProfileModalProps) {
  const { data: profile, isLoading } = useUserProfile(userId);

  const initials = profile?.name
    ?.split(" ").slice(0, 2).map((n: string) => n[0]).join("").toUpperCase() ?? "?";

  const isProfessor = profile?.role === "PROFESSOR" || profile?.role === "professor";
  const counts = profile?._count;

  const info = [
    profile?.email && { key: "email", icon: <Mail size={14} />, node: <a href={`mailto:${profile.email}`} className="truncate hover:underline decoration-signal underline-offset-4">{profile.email}</a> },
    profile?.department && { key: "dep", icon: <GraduationCap size={14} />, node: <span className="truncate">{profile.department}</span> },
    profile?.institution && { key: "inst", icon: <Building2 size={14} />, node: <span className="truncate">{profile.institution}</span> },
    profile?.phone && { key: "phone", icon: <Phone size={14} />, node: <span>{profile.phone}</span> },
  ].filter(Boolean) as { key: string; icon: React.ReactNode; node: React.ReactNode }[];

  return (
    <Modal
      open={!!userId}
      onClose={onClose}
      label={isLoading ? undefined : isProfessor ? "PROFESSOR" : "ALUNO"}
      title={isLoading ? "Perfil" : profile?.name ?? "Perfil"}
    >
      {isLoading ? (
        <div aria-busy="true" className="space-y-3">
          <span className="sr-only">Carregando…</span>
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-4 w-full" />)}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-xl overflow-hidden bg-sunken ring-1 ring-line flex items-center justify-center shrink-0">
              {profile?.avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={profile.avatar} alt={profile.name} className="w-full h-full object-cover" />
              ) : (
                <span aria-hidden="true" className="font-display font-bold text-xl text-ink">{initials}</span>
              )}
            </div>
            <Badge variant={isProfessor ? "brand" : "neutral"}>{isProfessor ? "Professor" : "Aluno"}</Badge>
          </div>

          {counts && (
            <DataList
              cols={3}
              items={[
                { label: "Projetos",      value: counts.ownedProjects  ?? 0 },
                { label: "Participações", value: counts.memberProjects ?? 0 },
                { label: "Publicações",   value: counts.publications   ?? 0 },
              ]}
            />
          )}

          {profile?.bio && <p className="text-sm text-muted leading-relaxed">{profile.bio}</p>}

          {info.length > 0 && (
            <ul className="space-y-2">
              {info.map(({ key, icon, node }) => (
                <li key={key} className="flex items-center gap-2.5 text-sm text-ink min-w-0">
                  <span aria-hidden="true" className="text-muted shrink-0">{icon}</span>
                  {node}
                </li>
              ))}
            </ul>
          )}

          {(profile?.linkedin || profile?.github) && (
            <div className="flex gap-2 flex-wrap">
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
            </div>
          )}

          <a
            href={`/usuarios/${userId}`}
            onClick={onClose}
            className="flex items-center justify-center min-h-11 sm:min-h-0 sm:py-2 border-t border-line text-sm font-semibold text-ink underline decoration-signal decoration-2 underline-offset-4"
          >
            Ver perfil completo →
          </a>
        </div>
      )}
    </Modal>
  );
}
