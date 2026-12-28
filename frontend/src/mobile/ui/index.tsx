import React from "react";
import { clsx } from "clsx";
import { X, CheckCircle2 } from "lucide-react";

// ── MButton ───────────────────────────────────────────────────────────────────
interface MButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "dark" | "danger";
  size?: "sm" | "md" | "lg";
  fullWidth?: boolean;
  loading?: boolean;
}
export function MButton({
  variant = "primary",
  size = "md",
  fullWidth,
  loading,
  children,
  className,
  disabled,
  ...props
}: MButtonProps) {
  const base =
    "inline-flex items-center justify-center gap-2 font-bold rounded-2xl transition-all duration-200 motion-safe:active:scale-[0.97] disabled:opacity-50 disabled:cursor-not-allowed select-none";
  const variants = {
    primary:
      "bg-brand-primary text-white hover:bg-brand-orange",
    secondary:
      "bg-white text-gray-700 border border-gray-200 hover:border-brand-gold/40",
    ghost: "text-brand-gold hover:bg-brand-gold-soft",
    dark: "bg-brand-black text-brand-gold-bright hover:bg-brand-dark2",
    danger: "bg-red-500 text-white hover:bg-red-600",
  };
  const sizes = {
    sm: "min-h-[36px] px-4 text-sm rounded-xl",
    md: "min-h-[48px] px-6 text-[15px]",
    lg: "min-h-[56px] px-8 text-base",
  };
  return (
    <button
      {...props}
      disabled={disabled || loading}
      className={clsx(base, variants[variant], sizes[size], fullWidth && "w-full", className)}
    >
      {loading && (
        <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
      )}
      {children}
    </button>
  );
}

// ── MCard ─────────────────────────────────────────────────────────────────────
interface MCardProps {
  children: React.ReactNode;
  className?: string;
  variant?: "default" | "elevated" | "glass" | "dark";
  onPress?: () => void;
}
export function MCard({ children, className, variant = "default", onPress }: MCardProps) {
  const variants = {
    default: "bg-white border border-gray-100/80 rounded-2xl shadow-card",
    elevated: "m-card-elevated",
    glass: "m-card-glass",
    dark: "m-card-dark text-white",
  };
  if (onPress) {
    return (
      <button
        onClick={onPress}
        className={clsx(
          "w-full text-left transition-all duration-200 motion-safe:active:scale-[0.98]",
          variants[variant],
          className
        )}
      >
        {children}
      </button>
    );
  }
  return (
    <div className={clsx(variants[variant], className)}>{children}</div>
  );
}

// ── MInput ────────────────────────────────────────────────────────────────────
interface MInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}
export function MInput({ label, error, leftIcon, rightIcon, className, ...props }: MInputProps) {
  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-semibold text-gray-700 mb-1.5">{label}</label>
      )}
      <div className="relative">
        {leftIcon && (
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
            {leftIcon}
          </div>
        )}
        <input
          {...props}
          className={clsx(
            "m-input",
            leftIcon && "pl-11",
            rightIcon && "pr-11",
            error && "border-red-400 focus:border-red-400 focus:ring-red-200",
            className
          )}
        />
        {rightIcon && (
          <div className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400">
            {rightIcon}
          </div>
        )}
      </div>
      {error && <p className="mt-1.5 text-xs text-red-500 font-medium">{error}</p>}
    </div>
  );
}

// ── MBadge ────────────────────────────────────────────────────────────────────
export function MBadge({
  children,
  color = "gold",
}: {
  children: React.ReactNode;
  color?: "gold" | "green" | "red" | "blue" | "orange" | "gray" | "purple";
}) {
  const colors: Record<string, string> = {
    gold: "bg-brand-gold-soft text-brand-gold border border-brand-gold/30",
    green: "bg-green-50 text-green-700 border border-green-200",
    red: "bg-red-50 text-red-700 border border-red-200",
    blue: "bg-blue-50 text-blue-700 border border-blue-200",
    orange: "bg-orange-50 text-orange-700 border border-orange-200",
    gray: "bg-gray-100 text-gray-600 border border-gray-200",
    purple: "bg-purple-50 text-purple-700 border border-purple-200",
  };
  return (
    <span
      className={clsx(
        "inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full",
        colors[color] || colors.gray
      )}
    >
      {children}
    </span>
  );
}

// ── MProgressBar ──────────────────────────────────────────────────────────────
export function MProgressBar({
  value,
  max,
  color = "gold",
  height = "h-1.5",
  animated = false,
}: {
  value: number;
  max: number;
  color?: "gold" | "green" | "blue" | "red" | "orange";
  height?: string;
  animated?: boolean;
}) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  const colors: Record<string, string> = {
    gold: "bg-brand-gold",
    green: "bg-green-500",
    blue: "bg-blue-500",
    red: "bg-red-500",
    orange: "bg-orange-500",
  };
  return (
    <div className={clsx("bg-gray-100 rounded-full overflow-hidden", height)}>
      <div
        className={clsx(
          "h-full rounded-full",
          colors[color] || colors.gold,
          animated && "transition-all duration-700 ease-out"
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

// ── MSkeleton ─────────────────────────────────────────────────────────────────
export function MSkeleton({ className }: { className?: string }) {
  return <div className={clsx("m-skeleton", className)} />;
}

// ── MSheet (Bottom Sheet) ─────────────────────────────────────────────────────
export function MSheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}) {
  React.useEffect(() => {
    if (open) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  if (!open) return null;
  return (
    <>
      <div className="m-sheet-overlay" onClick={onClose} />
      <div className="m-sheet-panel animate-fade-in-up">
        <div className="flex items-center justify-between px-5 pt-5 pb-3">
          <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto absolute top-3 left-1/2 -translate-x-1/2" />
          {title && (
            <h3 className="font-display font-bold text-base text-gray-900">{title}</h3>
          )}
          <button
            onClick={onClose}
            className="ml-auto w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={15} />
          </button>
        </div>
        <div className="px-5 pb-4">{children}</div>
      </div>
    </>
  );
}

// ── MEmptyState ───────────────────────────────────────────────────────────────
export function MEmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      <div className="mb-4 flex items-center justify-center">{typeof icon === "string" ? <span className="text-4xl">{icon}</span> : icon}</div>
      <h3 className="font-display font-bold text-lg text-gray-900 mb-2">{title}</h3>
      {description && <p className="text-sm text-gray-500 leading-relaxed mb-5">{description}</p>}
      {action}
    </div>
  );
}

// ── MErrorState ───────────────────────────────────────────────────────────────
export function MErrorState({
  title = "Không tải được dữ liệu",
  description,
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-14 px-6 text-center">
      <div className="w-14 h-14 rounded-full bg-red-50 flex items-center justify-center mb-4">
        <svg className="w-7 h-7 text-red-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v4m0 4h.01" strokeLinecap="round" />
        </svg>
      </div>
      <h3 className="font-display font-bold text-base text-gray-800 mb-1">{title}</h3>
      {description && (
        <p className="text-sm text-gray-500 leading-relaxed mb-5">{description}</p>
      )}
      {onRetry && (
        <MButton size="sm" variant="secondary" onClick={onRetry}>
          Thử lại
        </MButton>
      )}
    </div>
  );
}

// ── MSkeletonCard — card-shaped skeleton ──────────────────────────────────────
export function MSkeletonCard({ className }: { className?: string }) {
  return (
    <div className={clsx("bg-white rounded-2xl border border-gray-100 p-4 shadow-card space-y-3", className)}>
      <div className="flex items-center gap-3">
        <MSkeleton className="w-11 h-11 rounded-xl flex-shrink-0" />
        <div className="flex-1 space-y-2">
          <MSkeleton className="h-3.5 w-2/3" />
          <MSkeleton className="h-2.5 w-1/2" />
        </div>
      </div>
      <MSkeleton className="h-1.5 w-full rounded-full" />
    </div>
  );
}

// ── MSkeletonListRow — list row skeleton ──────────────────────────────────────
export function MSkeletonListRow({ className }: { className?: string }) {
  return (
    <div className={clsx("bg-white rounded-2xl border border-gray-100 px-4 py-3.5 flex items-center gap-3 shadow-card", className)}>
      <MSkeleton className="w-10 h-10 rounded-xl flex-shrink-0" />
      <div className="flex-1 space-y-2">
        <MSkeleton className="h-3 w-3/4" />
        <MSkeleton className="h-2.5 w-1/2" />
      </div>
      <MSkeleton className="w-16 h-5 rounded-full flex-shrink-0" />
    </div>
  );
}

// ── MSkeletonQuestion — question page skeleton ────────────────────────────────
export function MSkeletonQuestion() {
  return (
    <div className="practice-mobile-body px-4 space-y-4">
      <div className="space-y-2">
        <MSkeleton className="h-4 w-1/4" />
        <MSkeleton className="h-3.5 w-1/3" />
      </div>
      <MSkeleton className="h-28 w-full rounded-2xl" />
      <div className="space-y-2.5 pt-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <MSkeleton key={i} className="h-12 w-full rounded-xl" />
        ))}
      </div>
    </div>
  );
}

