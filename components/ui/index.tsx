"use client";
import Image from "next/image";
import { cn, AREA_LABELS } from "@/lib/utils";
import { forwardRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from "react";

// ─── Badge ────────────────────────────────────────────────────────────────────
type BadgeVariant = "brand" | "success" | "warning" | "neutral" | "danger";

const badgeStyles: Record<BadgeVariant, string> = {
  brand:   "bg-signal-soft text-signal-text ring-signal/40",
  success: "bg-ok-soft text-ok ring-ok/30",
  warning: "bg-warn-soft text-warn ring-warn/30",
  neutral: "bg-sunken text-muted ring-line",
  danger:  "bg-bad-soft text-bad ring-bad/30",
};

export function Badge({ children, variant = "neutral", className }: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  return (
    <span className={cn(
      "inline-flex items-center gap-1 h-6 px-2 rounded font-mono text-[11px] leading-none font-medium uppercase tracking-[0.06em] whitespace-nowrap ring-1 ring-inset",
      badgeStyles[variant],
      className,
    )}>
      {children}
    </span>
  );
}

// ─── Button ───────────────────────────────────────────────────────────────────
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "success";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}

const btnVariants = {
  primary:   "bg-signal text-on-signal shadow-[inset_0_1px_0_rgb(255_255_255/.35)] hover:shadow-glow hover:brightness-105",
  secondary: "bg-ink/[0.03] text-ink ring-1 ring-inset ring-line-strong/70 hover:bg-ink/[0.07] hover:ring-line-strong",
  ghost:     "text-muted hover:text-ink hover:bg-ink/[0.06]",
  danger:    "bg-bad text-paper hover:bg-bad/90",
  success:   "bg-ok text-paper hover:bg-ok/90",
};

const btnSizes = {
  sm: "h-8 px-3 text-[13px] gap-1.5",
  md: "h-11 sm:h-10 px-4 text-sm gap-2",
  lg: "h-12 px-6 text-[15px] gap-2",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", size = "md", loading, className, children, disabled, ...props }, ref) => (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center whitespace-nowrap font-medium rounded transition-[background-color,box-shadow,filter,color,transform] duration-200 ease-out active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100",
        btnVariants[variant],
        btnSizes[size],
        className,
      )}
      {...props}
    >
      {loading && (
        <svg className="animate-spin -ml-0.5 w-4 h-4" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
        </svg>
      )}
      {children}
    </button>
  ),
);
Button.displayName = "Button";

// ─── Input ────────────────────────────────────────────────────────────────────
interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, leftIcon, className, id, ...props }, ref) => {
    const inputId = id ?? label?.toLowerCase().replace(/\s/g, "-");
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={inputId} className="text-sm font-medium text-ink">
            {label}
          </label>
        )}
        <div className="relative">
          {leftIcon && (
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none">
              {leftIcon}
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            aria-invalid={error ? true : undefined}
            aria-describedby={error && inputId ? `${inputId}-error` : undefined}
            className={cn(
              "w-full h-11 sm:h-10 rounded border bg-surface text-sm text-ink placeholder:text-faint",
              "px-3 transition-all outline-none",
              "border-line-strong hover:border-ink/60",
              "focus:border-signal focus:ring-2 focus:ring-signal/25 focus-visible:outline-none",
              error && "border-bad focus:border-bad focus:ring-bad/25",
              leftIcon && "pl-9",
              className,
            )}
            {...props}
          />
        </div>
        {error && <p id={inputId ? `${inputId}-error` : undefined} role="alert" className="text-xs text-bad">{error}</p>}
        {hint && !error && <p className="text-xs text-muted">{hint}</p>}
      </div>
    );
  },
);
Input.displayName = "Input";

// ─── Textarea ─────────────────────────────────────────────────────────────────
interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, className, id, ...props }, ref) => {
    const inputId = id ?? label?.toLowerCase().replace(/\s/g, "-");
    return (
      <div className="flex flex-col gap-1.5">
        {label && <label htmlFor={inputId} className="text-sm font-medium text-ink">{label}</label>}
        <textarea
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error && inputId ? `${inputId}-error` : undefined}
          className={cn(
            "w-full rounded border bg-surface text-sm text-ink placeholder:text-faint",
            "p-3 transition-all outline-none resize-none",
            "border-line-strong hover:border-ink/60",
            "focus:border-signal focus:ring-2 focus:ring-signal/25 focus-visible:outline-none",
            error && "border-bad focus:border-bad focus:ring-bad/25",
            className,
          )}
          {...props}
        />
        {error && <p id={inputId ? `${inputId}-error` : undefined} role="alert" className="text-xs text-bad">{error}</p>}
      </div>
    );
  },
);
Textarea.displayName = "Textarea";

// ─── Select ───────────────────────────────────────────────────────────────────
interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: { value: string; label: string }[];
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, options, className, id, ...props }, ref) => {
    const inputId = id ?? label?.toLowerCase().replace(/\s/g, "-");
    return (
      <div className="flex flex-col gap-1.5">
        {label && <label htmlFor={inputId} className="text-sm font-medium text-ink">{label}</label>}
        <div className="relative">
        <svg aria-hidden="true" viewBox="0 0 16 16" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 6l4 4 4-4" /></svg>
        <select
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error && inputId ? `${inputId}-error` : undefined}
          className={cn(
            "w-full h-11 sm:h-10 rounded border bg-surface text-sm text-ink",
            "pl-3 pr-9 transition-all outline-none appearance-none",
            "border-line-strong hover:border-ink/60",
            "focus:border-signal focus:ring-2 focus:ring-signal/25 focus-visible:outline-none",
            error && "border-bad",
            className,
          )}
          {...props}
        >
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        </div>
        {error && <p id={inputId ? `${inputId}-error` : undefined} role="alert" className="text-xs text-bad">{error}</p>}
      </div>
    );
  },
);
Select.displayName = "Select";

// ─── Card ─────────────────────────────────────────────────────────────────────
export function Card({ children, className, hover = false }: {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
}) {
  return (
    <div className={cn(
      "bg-surface rounded-lg border border-line",
      hover && "spotlight transition-colors duration-200 hover:border-line-strong/70 cursor-pointer",
      className,
    )}>
      {children}
    </div>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded bg-sunken", className)} />;
}

// ─── Avatar ───────────────────────────────────────────────────────────────────
export function Avatar({ name, size = "md", src }: { name: string; size?: "sm" | "md" | "lg"; src?: string }) {
  const initials = name.split(" ").slice(0, 2).map((n) => n[0]).join("").toUpperCase();
  const sizes = { sm: "w-6 h-6 text-[10px]", md: "w-8 h-8 text-xs", lg: "w-10 h-10 text-sm" };
  const px = size === "sm" ? 24 : size === "lg" ? 40 : 32;
  return (
    <UserImg
      src={src}
      alt={name}
      size={px}
      className={cn("rounded object-cover ring-1 ring-line", sizes[size])}
      fallback={
        <div className={cn("rounded bg-sunken text-ink ring-1 ring-line font-display font-semibold flex items-center justify-center flex-shrink-0", sizes[size])}>
          {initials}
        </div>
      }
    />
  );
}

/** true só para URL http(s) bem formada. */
export function isHttpUrl(v?: string | null): v is string {
  if (!v) return false;
  try { return /^https?:$/.test(new URL(v).protocol); } catch { return false; }
}

/** Imagem de usuário (host arbitrário): sem otimizador/allowlist; src inválido ou quebrado cai no `fallback`. */
export function UserImg({ src, alt, size, className, fallback = null }: {
  src?: string | null; alt: string; size: number; className?: string; fallback?: ReactNode;
}) {
  const [failed, setFailed] = useState<string>();
  if (!isHttpUrl(src) || failed === src) return <>{fallback}</>;
  return <Image src={src} alt={alt} width={size} height={size} className={className} loading="lazy" unoptimized onError={() => setFailed(src)} />;
}

// ─── Empty State ──────────────────────────────────────────────────────────────
export function EmptyState({ icon, title, description, action }: {
  icon: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div role="status" className="flex flex-col items-center justify-center min-h-[200px] py-12 px-6 text-center gap-4 rounded border border-dashed border-line-strong bg-sunken bg-grid">
      <div className="w-12 h-12 rounded bg-surface ring-1 ring-line flex items-center justify-center text-muted">
        {icon}
      </div>
      <div>
        <p className="font-display font-semibold text-ink">{title}</p>
        {description && <p className="text-sm text-muted mt-1 max-w-sm">{description}</p>}
      </div>
      {action}
    </div>
  );
}

// ─── Tag (palavra-chave, não interativa) ─────────────────────────────────────
export function Tag({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center h-6 px-2 rounded border border-line font-mono text-[11px] text-muted max-w-full truncate", className)}>
      {children}
    </span>
  );
}

// ─── AreaTag: área de projeto como rótulo técnico com marcador neutro ───────
export function AreaTag({ area, className }: { area: string; className?: string }) {
  const key = area.toLowerCase();
  return (
    <span className={cn("inline-flex items-center gap-1.5 h-6 px-2 max-w-full min-w-0 rounded bg-sunken font-mono text-[11px] uppercase tracking-[0.04em] text-ink", className)}>
      <span aria-hidden="true" className="w-1.5 h-1.5 shrink-0 rounded-full bg-muted" />
      <span className="truncate">{AREA_LABELS[key] ?? area}</span>
    </span>
  );
}

// ─── Chip (filtro alternável; ativo = invertido) ─────────────────────────────
export const Chip = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }>(
  ({ active, className, children, ...props }, ref) => (
    <button
      ref={ref}
      type="button"
      aria-pressed={active}
      className={cn(
        "inline-flex items-center gap-1.5 h-11 sm:h-8 px-3 rounded-full border font-mono text-xs whitespace-nowrap transition-colors duration-200",
        active ? "bg-ink text-paper border-ink" : "bg-surface text-muted border-line hover:text-ink hover:border-line-strong",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  ),
);
Chip.displayName = "Chip";

// ─── PageHeader: rótulo mono + h1 + descrição + ações ────────────────────────
export function PageHeader({ label, icon, title, description, actions, className }: {
  label?: string;
  icon?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("flex flex-col md:flex-row md:items-end md:justify-between gap-4 pb-6 mb-8 border-b border-line", className)}>
      <div className="min-w-0">
        {label && (
          <p className="label-mono text-muted flex items-center gap-2 mb-2">
            {icon ?? <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-signal animate-pulse-dot" />}
            {label}
          </p>
        )}
        <h1 className="font-display font-semibold text-[30px] md:text-[44px] leading-[1.05] tracking-[-0.035em] text-sheen">{title}</h1>
        {description && <div className="text-muted mt-2 max-w-2xl">{description}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2 shrink-0">{actions}</div>}
    </header>
  );
}

// ─── DataList: pares rótulo mono + valor (fichas e painéis técnicos) ─────────
export function DataList({ items, className, cols = 2 }: {
  items: { label: string; value: React.ReactNode }[];
  className?: string;
  cols?: 2 | 3 | 4;
}) {
  const grid = { 2: "grid-cols-2 [&>*:last-child:nth-child(odd)]:col-span-2", 3: "grid-cols-2 sm:grid-cols-3 [&>*:last-child:nth-child(odd)]:col-span-2 sm:[&>*:last-child:nth-child(odd)]:col-span-1", 4: "grid-cols-2 sm:grid-cols-4 [&>*:last-child:nth-child(odd)]:col-span-2 sm:[&>*:last-child:nth-child(odd)]:col-span-1" }[cols];
  return (
    <dl className={cn("grid gap-px bg-line border border-line rounded overflow-hidden", grid, className)}>
      {items.map(({ label, value }) => (
        <div key={label} className="bg-surface px-3 py-2 min-w-0">
          <dt className="label-mono text-muted">{label}</dt>
          <dd className="text-sm text-ink mt-0.5 break-words">{value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
