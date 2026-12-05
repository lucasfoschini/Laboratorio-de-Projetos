"use client";

import Link from "next/link";
import NextImage from "next/image";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import { Bell, BellDot, LayoutDashboard, LogIn, LogOut, Menu, MessageSquare, Moon, Settings, Sun, UserCircle, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/auth";
import { useTheme } from "@/contexts/theme";
import { useNotificationSummary, useMarkNotificationRead, useMarkAllNotificationsRead, useClearAllReadNotifications } from "@/lib/hooks/useQueries";
import { Logo } from "@/components/layout/Logo";

const NAV = [
  { href: "/",            label: "Início"      },
  { href: "/projetos",    label: "Projetos"    },
  { href: "/publicacoes", label: "Publicações" },
  { href: "/ajuda",       label: "Ajuda"       },
] as const;

const NOTIF_SEEN_IDS_KEY = "@labativo:notif_seen_ids";
const NOTIF_DISMISSED_KEY = "@labativo:notif_dismissed_ids";

function getSeenNotifIds(): string[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(localStorage.getItem(NOTIF_SEEN_IDS_KEY) ?? "[]"); } catch { return []; }
}
function saveSeenNotifIds(ids: string[]) {
  if (typeof window !== "undefined") localStorage.setItem(NOTIF_SEEN_IDS_KEY, JSON.stringify(ids.slice(-300)));
}
function getDismissedIds(): string[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(localStorage.getItem(NOTIF_DISMISSED_KEY) ?? "[]"); } catch { return []; }
}
function addDismissedId(id: string) {
  const ids = getDismissedIds();
  if (!ids.includes(id)) { ids.push(id); localStorage.setItem(NOTIF_DISMISSED_KEY, JSON.stringify(ids)); }
}

function publicationSuggestionHref(message?: string): Route {
  const publicationId = message?.match(/\[pubId:([^\]]+)\]/)?.[1];
  return publicationId ? `/publicacoes/${publicationId}/editar` as Route : "/dashboard";
}

function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [seenIds, _setSeenIds] = useState<string[]>([]);
  const [expandedNotifId, setExpandedNotifId] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  // ✅ 1 request em vez de 4
  const { data: summary } = useNotificationSummary(true);
  const markReadMut = useMarkNotificationRead();
  const markReadAllMut = useMarkAllNotificationsRead();
  const clearReadMut = useClearAllReadNotifications();

  const pending       = summary?.pendingRequests    ?? [];
  const subscriptions = summary?.subscriptions       ?? [];
  const activity      = summary?.activity            ?? { posts: [], publications: [] };
  const systemNotifs  = summary?.systemNotifications ?? [];

  // Carrega estado persistido no mount
  useEffect(() => {
    _setSeenIds(getSeenNotifIds());
    setDismissedIds(getDismissedIds());
  }, []);

  const pendingCount = Array.isArray(pending) ? pending.length : 0;

  // Filtra atividade para mostrar apenas itens criados APÓS a inscrição do usuário naquele projeto
  const subDateMap = useMemo(() => {
    const map: Record<string, string> = {};
    (Array.isArray(subscriptions) ? subscriptions : []).forEach((s: any) => {
      if (s.projectId && (s.subscribedAt || s.createdAt)) {
        map[s.projectId] = s.subscribedAt ?? s.createdAt;
      }
    });
    return map;
  }, [subscriptions]);

  const activityPosts = useMemo(() => {
    return (activity?.posts ?? []).filter((post: any) => {
      const subDate = subDateMap[post.projectId];
      if (!subDate || !post.createdAt) return true;
      return new Date(post.createdAt) >= new Date(subDate);
    });
  }, [activity?.posts, subDateMap]);

  const activityPubs = useMemo(() => {
    return (activity?.publications ?? []).filter((pub: any) => {
      const subDate = subDateMap[pub.projectId];
      if (!subDate || !pub.createdAt) return true;
      return new Date(pub.createdAt) >= new Date(subDate);
    });
  }, [activity?.publications, subDateMap]);

  // Filtra itens já dispensados individualmente
  const visiblePending = useMemo(() => {
    const arr = Array.isArray(pending) ? pending : [];
    return arr.filter((r: any) => !dismissedIds.includes(r.id));
  }, [pending, dismissedIds]);

  const visiblePosts = useMemo(() => activityPosts.filter((p: any) => !dismissedIds.includes(p.id)), [activityPosts, dismissedIds]);
  const visiblePubs  = useMemo(() => activityPubs.filter((p: any) => !dismissedIds.includes(p.id)), [activityPubs, dismissedIds]);

  // Notificações do sistema (leave, remove, aceitação, etc.)
  const visibleSystemNotifs = useMemo(() => {
    const arr = Array.isArray(systemNotifs) ? systemNotifs : [];
    return arr.filter((n: any) => !dismissedIds.includes(n.id) && !n.read);
  }, [systemNotifs, dismissedIds]);

  // IDs de todas as notificações visíveis (prefixados para evitar colisão entre tipos)
  const allVisibleIds = useMemo(() => [
    ...visiblePending.map((r: any) => `req:${r.id}`),
    ...visiblePosts.map((p: any) => `post:${p.id}`),
    ...visiblePubs.map((p: any) => `pub:${p.id}`),
    ...visibleSystemNotifs.map((n: any) => `notif:${n.id}`),
  ], [visiblePending, visiblePosts, visiblePubs, visibleSystemNotifs]);

  // Conta notificações cujos IDs ainda não foram "vistos" pelo usuário
  const unseenCount = useMemo(() => {
    const seen = new Set(seenIds);
    return allVisibleIds.filter(id => !seen.has(id)).length;
  }, [allVisibleIds, seenIds]);

  const totalVisible = visiblePending.length + visiblePosts.length + visiblePubs.length + visibleSystemNotifs.length;
  const showBadge    = unseenCount > 0 && !open;

  // Fecha ao clicar fora
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleToggle = () => {
    const willOpen = !open;
    setOpen(willOpen);
    if (willOpen) {
      // Marca todos os IDs atuais como "vistos" localmente (badge zera)
      const merged = [...new Set([...seenIds, ...allVisibleIds])].slice(-300);
      _setSeenIds(merged);
      saveSeenNotifIds(merged);
    }
  };

  const handleDismiss = (id: string) => {
    addDismissedId(id);
    setDismissedIds((prev) => [...prev, id]);
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={open}
        aria-label={unseenCount > 0 ? `Notificações, ${unseenCount} não vistas` : "Notificações"}
        title="Notificações"
        className="relative w-10 h-10 inline-flex items-center justify-center rounded text-muted hover:text-ink hover:bg-sunken transition-colors"
      >
        {showBadge ? <BellDot size={18} className="text-ink" /> : <Bell size={18} />}
        {showBadge && (
          <span aria-hidden="true" className="absolute top-1 right-1 min-w-4 h-4 px-1 rounded-sm bg-signal text-on-signal font-mono text-[10px] font-semibold flex items-center justify-center leading-none">
            {unseenCount > 9 ? "9+" : unseenCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notificações"
          onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}
          className="fixed inset-x-2 top-16 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[360px] bg-surface border border-line rounded-lg shadow-card-lg z-50 overflow-hidden"
        >
          <div className="px-4 h-12 border-b border-line flex items-center justify-between">
            <p className="label-mono text-ink">Notificações</p>
            <button type="button" onClick={() => setOpen(false)} aria-label="Fechar notificações" className="w-9 h-9 -mr-2 inline-flex items-center justify-center rounded text-muted hover:text-ink hover:bg-sunken">
              <X size={15} />
            </button>
          </div>
          <div className="max-h-[70vh] sm:max-h-96 overflow-y-auto">
            {totalVisible === 0 ? (
              <div className="px-4 py-10 text-center bg-grid">
                <p className="text-sm text-muted">Nenhuma notificação por enquanto</p>
              </div>
            ) : (
              <>
                {visiblePending.length > 0 && (
                  <>
                    <NotifGroup>{visiblePending.length} solicitação{visiblePending.length !== 1 ? "ões" : ""} pendente{visiblePending.length !== 1 ? "s" : ""}</NotifGroup>
                    {visiblePending.slice(0, 4).map((req: any) => (
                      <NotifRow
                        key={req.id}
                        expanded={expandedNotifId === `req:${req.id}`}
                        onToggle={() => setExpandedNotifId(expandedNotifId === `req:${req.id}` ? null : `req:${req.id}`)}
                        onDismiss={() => handleDismiss(req.id)}
                        icon={req.user?.avatar
                          ? <NextImage src={req.user.avatar} alt="" width={28} height={28} className="w-7 h-7 rounded object-cover" loading="lazy" />
                          : <span className="font-display text-[11px] font-semibold">{req.user?.name?.[0]?.toUpperCase() ?? "?"}</span>}
                        title={`${req.user?.name ?? "Usuário"} quer entrar em`}
                        subtitle={req.project?.title ?? "seu projeto"}
                        action={<NotifLink href="/dashboard?tab=requests" onClick={() => { setOpen(false); handleDismiss(req.id); }}>Revisar solicitação</NotifLink>}
                      />
                    ))}
                    {visiblePending.length > 4 && (
                      <Link href="/dashboard?tab=requests" onClick={() => setOpen(false)}
                        className="block px-4 py-3 text-xs text-center font-semibold text-ink hover:bg-sunken border-b border-line">
                        Ver todas as {visiblePending.length} solicitações →
                      </Link>
                    )}
                  </>
                )}

                {(visiblePosts.length + visiblePubs.length) > 0 && (
                  <>
                    <NotifGroup>Novidades nos projetos que você acompanha</NotifGroup>
                    {visiblePosts.slice(0, 3).map((post: any) => (
                      <NotifRow
                        key={post.id}
                        expanded={expandedNotifId === `post:${post.id}`}
                        onToggle={() => setExpandedNotifId(expandedNotifId === `post:${post.id}` ? null : `post:${post.id}`)}
                        onDismiss={() => handleDismiss(post.id)}
                        icon={<MessageSquare size={13} />}
                        title={post.title}
                        subtitle={`Atualização em ${post.project?.title ?? ""}`}
                        more={post.title?.length > 40}
                        action={<NotifLink href={`/projetos/${post.projectId}` as Route} onClick={() => { setOpen(false); handleDismiss(post.id); }}>Ver postagem</NotifLink>}
                      />
                    ))}
                    {visiblePubs.slice(0, 2).map((pub: any) => (
                      <NotifRow
                        key={pub.id}
                        expanded={expandedNotifId === `pub:${pub.id}`}
                        onToggle={() => setExpandedNotifId(expandedNotifId === `pub:${pub.id}` ? null : `pub:${pub.id}`)}
                        onDismiss={() => handleDismiss(pub.id)}
                        icon={<span className="font-mono text-[9px] font-semibold">PUB</span>}
                        title={pub.title}
                        subtitle={`Nova publicação em ${pub.project?.title ?? ""}`}
                        more={pub.title?.length > 40}
                        action={<NotifLink href="/publicacoes" onClick={() => { setOpen(false); handleDismiss(pub.id); }}>Ver publicações</NotifLink>}
                      />
                    ))}
                  </>
                )}

                {visibleSystemNotifs.length > 0 && (
                  <>
                    <NotifGroup>Avisos do sistema</NotifGroup>
                    {visibleSystemNotifs.slice(0, 5).map((notif: any) => (
                      <NotifRow
                        key={notif.id}
                        expanded={expandedNotifId === notif.id}
                        onToggle={() => setExpandedNotifId(expandedNotifId === notif.id ? null : notif.id)}
                        onDismiss={() => { handleDismiss(notif.id); markReadMut.mutate(notif.id); }}
                        tone={notif.type === "REQUEST_ACCEPTED" ? "ok" : notif.type === "MEMBER_REMOVED" ? "bad" : undefined}
                        icon={<span className="text-[11px] font-bold">
                          {notif.type === "REQUEST_ACCEPTED" ? "✓" : notif.type === "MEMBER_REMOVED" ? "✕" : notif.type === "JOIN_REQUEST" ? "★" : "!"}
                        </span>}
                        title={notif.message?.replace(/\s*\[pubId:[^\]]+\]/, "")}
                        clampTitle={2}
                        subtitle={notif.createdAt ? new Date(notif.createdAt).toLocaleDateString("pt-BR") : undefined}
                        monoSubtitle
                        more={notif.message?.length > 80}
                        action={
                          <NotifLink
                            href={
                              notif.type === "PUBLICATION_SUGGESTION" ||
                              notif.type === "PUBLICATION_SUBMITTED" ||
                              notif.type === "PUBLICATION_RESUBMITTED" ? publicationSuggestionHref(notif.message) :
                              notif.type === "PUBLICATION_PENDING"    ? "/dashboard?tab=requests" :
                              notif.type === "JOIN_REQUEST"           ? "/dashboard?tab=requests" :
                              notif.projectId ? `/projetos/${notif.projectId}` as Route :
                              notif.project?.id ? `/projetos/${notif.project.id}` as Route : "/dashboard"
                            }
                            onClick={() => { setOpen(false); handleDismiss(notif.id); markReadMut.mutate(notif.id); }}
                          >
                            Ir para
                          </NotifLink>
                        }
                      />
                    ))}
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function NotifGroup({ children }: { children: React.ReactNode }) {
  return (
    <div className="px-4 py-2 bg-sunken border-b border-line flex items-center gap-2">
      <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-signal" />
      <p className="label-mono text-muted">{children}</p>
    </div>
  );
}

function NotifLink({ href, onClick, children }: { href: Route; onClick: () => void; children: React.ReactNode }) {
  return (
    <Link href={href} onClick={onClick} className="inline-flex items-center gap-1 mt-2 text-xs font-semibold text-ink underline underline-offset-4 decoration-signal decoration-2 hover:decoration-ink">
      {children} →
    </Link>
  );
}

function NotifRow({ expanded, onToggle, onDismiss, icon, title, subtitle, action, more, clampTitle = 1, monoSubtitle, tone }: {
  expanded: boolean;
  onToggle: () => void;
  onDismiss: () => void;
  icon: React.ReactNode;
  title?: string;
  subtitle?: string;
  action: React.ReactNode;
  more?: boolean;
  clampTitle?: 1 | 2;
  monoSubtitle?: boolean;
  tone?: "ok" | "bad";
}) {
  return (
    <div className="flex items-start gap-3 px-4 py-3 hover:bg-sunken/60 transition-colors border-b border-line last:border-0">
      <div className="flex-1 min-w-0">
        <button type="button" onClick={onToggle} aria-expanded={expanded} className="flex items-start gap-3 w-full min-w-0 text-left">
          <span className={cn(
            "w-7 h-7 rounded flex items-center justify-center flex-shrink-0 mt-0.5 overflow-hidden",
            tone === "ok" ? "bg-ok-soft text-ok" : tone === "bad" ? "bg-bad-soft text-bad" : "bg-sunken text-ink",
          )}>
            {icon}
          </span>
          <span className="min-w-0 flex-1">
            <span className={cn("block text-xs font-semibold text-ink", !expanded && (clampTitle === 2 ? "line-clamp-2" : "line-clamp-1"))}>{title}</span>
            {subtitle && <span className={cn("block text-muted truncate mt-0.5", monoSubtitle ? "label-mono" : "text-xs")}>{subtitle}</span>}
            {!expanded && more && <span className="label-mono text-muted">ver mais</span>}
          </span>
        </button>
        {expanded && <div className="pl-10">{action}</div>}
      </div>
      <button type="button" onClick={onDismiss} aria-label="Dispensar notificação" title="Dispensar" className="flex-shrink-0 w-8 h-8 -mr-1 inline-flex items-center justify-center rounded text-muted hover:text-ink hover:bg-sunken transition-colors">
        <X size={13} />
      </button>
    </div>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const initials = user?.name?.split(" ").slice(0, 2).map((n) => n[0]).join("").toUpperCase() ?? "??";
  const firstName = user?.name?.split(" ")[0];

  const isActive = (href: string) => href === "/" ? pathname === "/" : pathname.startsWith(href);

  const linkCls = (href: string) => cn(
    "relative h-8 inline-flex items-center px-3 rounded-full text-sm font-medium transition-colors duration-200",
    isActive(href) ? "text-ink bg-ink/[0.07]" : "text-muted hover:text-ink",
  );
  const mobileLinkCls = (href: string) => cn(
    "flex items-center gap-3 h-12 px-3 rounded text-[15px] font-medium transition-colors border-l-2",
    isActive(href) ? "border-signal bg-ink/[0.06] text-ink" : "border-transparent text-muted hover:text-ink hover:bg-sunken",
  );
  const iconBtn = "w-10 h-10 inline-flex items-center justify-center rounded text-muted hover:text-ink hover:bg-sunken transition-colors";

  return (
    <header className="sticky top-0 z-50 bg-paper/70 backdrop-blur-xl backdrop-saturate-150 border-b border-line/80">
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-[60] focus:px-4 focus:py-2 focus:rounded focus:bg-ink focus:text-paper focus:text-sm">
        Ir para o conteúdo
      </a>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 h-14 md:h-16">

          <div className="flex items-center gap-8 min-w-0">
            <Link href="/" aria-label="LEXA, página inicial" className="flex-shrink-0 rounded">
              <Logo />
            </Link>

            <nav aria-label="Principal" className="hidden md:flex items-center gap-0.5">
              {NAV.map(({ href, label }) => (
                <Link key={href} href={href} aria-current={isActive(href) ? "page" : undefined} className={linkCls(href)}>
                  {label}
                </Link>
              ))}
              {isAuthenticated && (
                <Link href="/dashboard" aria-current={isActive("/dashboard") ? "page" : undefined} className={linkCls("/dashboard")}>
                  Dashboard
                </Link>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={(e) => toggleTheme(e.currentTarget)}
              aria-label={theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro"}
              title={theme === "dark" ? "Modo claro" : "Modo escuro"}
              className={cn(iconBtn, "hidden md:inline-flex")}
            >
              {theme === "dark" ? <Sun key="sun" size={18} className="icon-in" /> : <Moon key="moon" size={18} className="icon-in" />}
            </button>
            {isAuthenticated ? (
              <>
                <NotificationBell />
                <Link href="/perfil" aria-label="Configurações" title="Configurações" className={cn(iconBtn, "hidden md:inline-flex")}>
                  <Settings size={18} />
                </Link>
                <span aria-hidden="true" className="hidden md:block w-px h-6 bg-line mx-2" />
                <Link href="/dashboard" className="hidden md:flex items-center gap-2 h-10 pl-1 pr-3 rounded hover:bg-sunken transition-colors">
                  {user?.avatar ? (
                    <NextImage src={user.avatar} alt="" width={28} height={28} className="w-7 h-7 rounded object-cover ring-1 ring-line" loading="lazy" />
                  ) : (
                    <span aria-hidden="true" className="w-7 h-7 rounded bg-sunken ring-1 ring-line flex items-center justify-center font-display text-[11px] font-semibold text-ink">{initials}</span>
                  )}
                  <span className="text-sm font-medium text-ink">{firstName}</span>
                </Link>
                <button type="button" onClick={logout} aria-label="Sair" title="Sair" className={cn(iconBtn, "hidden md:inline-flex hover:text-bad")}>
                  <LogOut size={18} />
                </button>
              </>
            ) : (
              <div className="hidden md:flex items-center gap-2">
                <Link href="/auth/login" className="h-10 inline-flex items-center px-4 rounded text-sm font-semibold text-ink hover:bg-sunken transition-colors">Entrar</Link>
                <Link href="/auth/register" className="h-10 inline-flex items-center px-4 rounded text-sm font-semibold bg-ink text-paper hover:bg-ink/85 transition-colors">Cadastrar</Link>
              </div>
            )}

            <button
              type="button"
              className={cn(iconBtn, "md:hidden w-11 h-11")}
              onClick={() => setOpen(!open)}
              aria-expanded={open}
              aria-controls="menu-mobile"
              aria-label={open ? "Fechar menu" : "Abrir menu"}
            >
              {open ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </div>

      {open && (
        <div
          id="menu-mobile"
          onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}
          className="md:hidden border-t border-line bg-paper px-4 py-3 flex flex-col gap-1 max-h-[calc(100vh-56px)] overflow-y-auto"
        >
          <nav aria-label="Principal (mobile)" className="flex flex-col gap-1">
            {NAV.map(({ href, label }) => (
              <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={isActive(href) ? "page" : undefined} className={mobileLinkCls(href)}>
                {label}
              </Link>
            ))}
            {isAuthenticated && (
              <>
                <Link href="/dashboard" onClick={() => setOpen(false)} aria-current={isActive("/dashboard") ? "page" : undefined} className={mobileLinkCls("/dashboard")}>
                  <LayoutDashboard size={16} /> Dashboard
                </Link>
                <Link href="/perfil" onClick={() => setOpen(false)} aria-current={isActive("/perfil") ? "page" : undefined} className={mobileLinkCls("/perfil")}>
                  <Settings size={16} /> Configurações
                </Link>
              </>
            )}
          </nav>
          <button type="button" onClick={(e) => toggleTheme(e.currentTarget)} className={mobileLinkCls("#tema")}>
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            {theme === "dark" ? "Modo claro" : "Modo escuro"}
          </button>
          <div className="pt-3 mt-2 border-t border-line flex flex-col gap-1">
            {isAuthenticated ? (
              <>
                <div className="flex items-center gap-3 px-3 py-2">
                  {user?.avatar ? (
                    <NextImage src={user.avatar} alt="" width={36} height={36} className="w-9 h-9 rounded object-cover ring-1 ring-line" loading="lazy" />
                  ) : (
                    <span aria-hidden="true" className="w-9 h-9 rounded bg-sunken ring-1 ring-line flex items-center justify-center font-display text-xs font-semibold text-ink">{initials}</span>
                  )}
                  <div>
                    <p className="text-sm font-semibold text-ink">{user?.name}</p>
                    <p className="label-mono text-muted">{user?.role === "professor" ? "Professor" : "Aluno"}</p>
                  </div>
                </div>
                <button type="button" onClick={() => { setOpen(false); logout(); }} className="flex items-center gap-3 h-12 px-3 rounded text-[15px] font-medium text-bad hover:bg-bad-soft transition-colors">
                  <LogOut size={16} /> Sair
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Link href="/auth/login" onClick={() => setOpen(false)} className="h-12 inline-flex items-center justify-center gap-2 rounded text-sm font-semibold text-ink ring-1 ring-inset ring-line-strong">
                  <LogIn size={16} /> Entrar
                </Link>
                <Link href="/auth/register" onClick={() => setOpen(false)} className="h-12 inline-flex items-center justify-center gap-2 rounded text-sm font-semibold bg-ink text-paper">
                  <UserCircle size={16} /> Cadastrar
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
