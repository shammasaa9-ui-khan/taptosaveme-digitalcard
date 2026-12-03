import Link from "next/link";
import { Nfc } from "lucide-react";
import { ROUTES } from "@/constants";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  href?: string;
  inverted?: boolean;
  className?: string;
}

export function BrandLogo({
  href = ROUTES.HOME,
  inverted = false,
  className,
}: BrandLogoProps) {
  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-2.5 group", className)}
    >
      <span
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-xl transition-transform group-hover:scale-105",
          inverted
            ? "bg-white text-violet-700"
            : "bg-gradient-to-br from-violet-700 to-purple-600 text-white shadow-sm shadow-violet-700/25"
        )}
      >
        <Nfc className="h-5 w-5" aria-hidden="true" />
      </span>
      <span
        className={cn(
          "text-lg font-bold tracking-tight",
          inverted ? "text-white" : "text-slate-900"
        )}
      >
        TapTo<span className={inverted ? "text-violet-200" : "text-violet-700"}>SaveMe</span>
      </span>
    </Link>
  );
}
