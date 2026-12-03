import { Layers } from "lucide-react";
import { Badge, SurfaceCard } from "@/components/ui";

interface RoutePlaceholderProps {
  title: string;
  description: string;
  routePath: string;
  modulePath?: string;
  badgeText?: string;
}

export function RoutePlaceholder({
  title,
  description,
  routePath,
  modulePath,
  badgeText = "Phase 1 Route Placeholder",
}: RoutePlaceholderProps) {
  return (
    <SurfaceCard className="border-dashed border-violet-200 bg-gradient-to-br from-white to-violet-50/40 p-6 sm:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <Badge>{badgeText}</Badge>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {title}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            {description}
          </p>
        </div>
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
          <Layers className="h-5 w-5" aria-hidden="true" />
        </div>
      </div>

      <dl className="mt-6 grid gap-3 border-t border-violet-100 pt-5 text-xs sm:grid-cols-2">
        <div className="rounded-xl bg-white px-4 py-3 ring-1 ring-violet-100">
          <dt className="font-semibold uppercase tracking-wider text-slate-500">
            Route
          </dt>
          <dd className="mt-1 font-mono text-sm text-violet-800">{routePath}</dd>
        </div>
        {modulePath ? (
          <div className="rounded-xl bg-white px-4 py-3 ring-1 ring-violet-100">
            <dt className="font-semibold uppercase tracking-wider text-slate-500">
              Feature Module
            </dt>
            <dd className="mt-1 font-mono text-sm text-slate-700">
              {modulePath}
            </dd>
          </div>
        ) : null}
      </dl>
    </SurfaceCard>
  );
}
