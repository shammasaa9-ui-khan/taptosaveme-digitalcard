import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type BadgeVariant = "purple" | "neutral" | "outline";

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  purple: "bg-violet-100 text-violet-800 border border-violet-200",
  neutral: "bg-slate-100 text-slate-700 border border-slate-200",
  outline: "bg-white text-violet-700 border border-violet-300",
};

export function Badge({
  children,
  variant = "purple",
  className,
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold tracking-wide",
        VARIANT_CLASSES[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
