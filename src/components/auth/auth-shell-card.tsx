import type { ReactNode } from "react";
import Link from "next/link";
import { ROUTES } from "@/constants";
import { BrandLogo } from "@/components/shared";
import { Badge, SurfaceCard } from "@/components/ui";

interface AuthShellCardProps {
  title: string;
  description: string;
  badgeText?: string;
  children?: ReactNode;
}

export function AuthShellCard({
  title,
  description,
  badgeText = "Account Access",
  children,
}: AuthShellCardProps) {
  return (
    <SurfaceCard className="w-full max-w-md space-y-6 p-7 sm:p-8">
      <div className="space-y-3 text-center">
        <div className="flex justify-center">
          <BrandLogo />
        </div>
        <div className="flex justify-center">
          <Badge>{badgeText}</Badge>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {title}
        </h1>
        <p className="text-sm leading-relaxed text-slate-600">{description}</p>
      </div>

      {children}

      <div className="border-t border-violet-100 pt-4 text-center text-xs text-slate-500">
        <Link href={ROUTES.HOME} className="font-medium text-violet-700 hover:underline">
          Return to TapToSaveMe Home
        </Link>
      </div>
    </SurfaceCard>
  );
}
