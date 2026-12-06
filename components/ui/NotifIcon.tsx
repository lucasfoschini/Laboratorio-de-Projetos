import { Bell, BookOpenCheck, BookX, CalendarCheck, FilePlus2, FileSearch, Lightbulb, LogOut, MessageSquare, UserCheck, UserMinus, UserPlus, UserX, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type Tone = "signal" | "ok" | "warn" | "bad" | "neutral";

// Texto sempre sobre o par -soft do mesmo token (AA nos dois temas); signal usa signal-text.
const TONE: Record<Tone, string> = {
  signal:  "bg-signal-soft text-signal-text",
  ok:      "bg-ok-soft text-ok",
  warn:    "bg-warn-soft text-warn",
  bad:     "bg-bad-soft text-bad",
  neutral: "bg-sunken text-ink",
};

// Tipos de notificação da API (NotificationService.create) + tipos de atividade do sino.
const MAP: Record<string, { icon: LucideIcon; tone: Tone }> = {
  NEW_PUBLICATION:          { icon: FilePlus2,     tone: "signal" },
  NEW_POST:                 { icon: MessageSquare, tone: "neutral" },
  JOIN_REQUEST:             { icon: UserPlus,      tone: "signal" },
  REQUEST_ACCEPTED:         { icon: UserCheck,     tone: "ok" },
  REQUEST_REJECTED:         { icon: UserX,         tone: "bad" },
  MEMBER_LEFT:              { icon: LogOut,        tone: "warn" },
  MEMBER_REMOVED:           { icon: UserMinus,     tone: "bad" },
  ACTIVITY_ASSIGNED:        { icon: CalendarCheck, tone: "signal" },
  PUBLICATION_SUGGESTION:   { icon: Lightbulb,     tone: "warn" },
  PUBLICATION_APPROVED:     { icon: BookOpenCheck, tone: "ok" },
  PUBLICATION_REJECTED:     { icon: BookX,         tone: "bad" },
  PUBLICATION_PENDING:      { icon: FileSearch,    tone: "warn" },
  PUBLICATION_SUBMITTED:    { icon: FileSearch,    tone: "warn" },
  PUBLICATION_RESUBMITTED:  { icon: FileSearch,    tone: "warn" },
};

export function NotifIcon({ type, size = 28, className }: { type?: string; size?: number; className?: string }) {
  const { icon: Icon, tone } = (type && MAP[type]) || { icon: Bell, tone: "neutral" as Tone };
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={cn("rounded flex items-center justify-center flex-shrink-0", TONE[tone], className)}
    >
      <Icon size={Math.round(size * (size < 20 ? 0.65 : 0.5))} strokeWidth={size < 20 ? 2.5 : 2} />
    </span>
  );
}
