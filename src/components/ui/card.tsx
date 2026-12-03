import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SurfaceCardProps {
  children: ReactNode;
  className?: string;
}

export function SurfaceCard({ children, className }: SurfaceCardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-violet-100 bg-white p-6 shadow-sm shadow-violet-950/[0.03]",
        className
      )}
    >
      {children}
    </div>
  );
}
