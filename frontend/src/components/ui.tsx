import type { ReactNode } from "react";

// --- Panel / Card ---------------------------------------------------------- //
export function Panel({
  children,
  className = "",
  title,
  subtitle,
  actions,
}: {
  children: ReactNode;
  className?: string;
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <section
      className={`bg-panel border border-edge rounded-lg ${className}`}
    >
      {(title || actions) && (
        <header className="flex items-start justify-between gap-3 px-4 py-3 border-b border-edge">
          <div>
            {title && <h3 className="text-sm font-semibold text-ink">{title}</h3>}
            {subtitle && <p className="text-xs text-muted mt-0.5">{subtitle}</p>}
          </div>
          {actions}
        </header>
      )}
      {children}
    </section>
  );
}

// --- Metric card ----------------------------------------------------------- //
export function Metric({
  label,
  value,
  sub,
  tone = "default",
  hint,
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "default" | "positive" | "negative" | "warn";
  hint?: string;
}) {
  const toneClass =
    tone === "positive"
      ? "text-positive"
      : tone === "negative"
        ? "text-negative"
        : tone === "warn"
          ? "text-warn"
          : "text-ink";
  return (
    <div className="bg-panel border border-edge rounded-lg px-4 py-3" title={hint}>
      <div className="text-2xs uppercase tracking-wider text-faint font-medium">{label}</div>
      <div className={`mt-1.5 text-2xl font-semibold tnum ${toneClass}`}>{value}</div>
      {sub && <div className="mt-0.5 text-xs text-muted tnum">{sub}</div>}
    </div>
  );
}

// --- Button ---------------------------------------------------------------- //
export function Button({
  children,
  onClick,
  variant = "default",
  disabled,
  type = "button",
  className = "",
  size = "md",
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "default" | "primary" | "ghost" | "danger";
  disabled?: boolean;
  type?: "button" | "submit";
  className?: string;
  size?: "sm" | "md";
}) {
  const base =
    "inline-flex items-center justify-center gap-1.5 rounded-md font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed";
  const sizes = size === "sm" ? "text-xs px-2.5 py-1.5" : "text-sm px-3.5 py-2";
  const variants = {
    default: "bg-panel border border-edge text-ink hover:bg-edge/40",
    primary: "bg-accent text-white hover:opacity-90",
    ghost: "text-muted hover:text-ink hover:bg-edge/40",
    danger: "border border-negative/40 text-negative hover:bg-negative/10",
  }[variant];
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={`${base} ${sizes} ${variants} ${className}`}>
      {children}
    </button>
  );
}

// --- Badge ----------------------------------------------------------------- //
export function Badge({
  children,
  tone = "default",
}: {
  children: ReactNode;
  tone?: "default" | "positive" | "negative" | "warn" | "accent";
}) {
  const tones = {
    default: "bg-edge/50 text-muted",
    positive: "bg-positive/15 text-positive",
    negative: "bg-negative/15 text-negative",
    warn: "bg-warn/15 text-warn",
    accent: "bg-accent/15 text-accent",
  }[tone];
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-2xs font-medium ${tones}`}>
      {children}
    </span>
  );
}

// --- Empty state ----------------------------------------------------------- //
export function EmptyState({
  title,
  message,
  action,
}: {
  title: string;
  message: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-6">
      <div className="w-10 h-10 rounded-lg border border-edge grid place-items-center text-faint mb-3">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M3 3v18h18" />
          <path d="M7 14l3-3 3 3 4-5" />
        </svg>
      </div>
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      <p className="text-xs text-muted mt-1 max-w-sm">{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

// --- Skeleton -------------------------------------------------------------- //
export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton ${className}`} />;
}

export function SkeletonCards({ n = 4 }: { n?: number }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {Array.from({ length: n }).map((_, i) => (
        <Skeleton key={i} className="h-[86px]" />
      ))}
    </div>
  );
}

// --- Alert ----------------------------------------------------------------- //
export function Alert({
  tone = "negative",
  children,
  onClose,
}: {
  tone?: "negative" | "warn" | "accent";
  children: ReactNode;
  onClose?: () => void;
}) {
  const tones = {
    negative: "border-negative/40 bg-negative/10 text-negative",
    warn: "border-warn/40 bg-warn/10 text-warn",
    accent: "border-accent/40 bg-accent/10 text-accent",
  }[tone];
  return (
    <div className={`flex items-start justify-between gap-3 border rounded-md px-3 py-2 text-sm ${tones}`}>
      <div>{children}</div>
      {onClose && (
        <button onClick={onClose} className="opacity-70 hover:opacity-100 text-xs">
          ✕
        </button>
      )}
    </div>
  );
}
