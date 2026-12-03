"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogOut } from "lucide-react";
import { ROUTES } from "@/constants";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

interface SignOutButtonProps {
  className?: string;
  compact?: boolean;
}

export function SignOutButton({
  className,
  compact = false,
}: SignOutButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleSignOut() {
    startTransition(async () => {
      try {
        const supabase = createSupabaseBrowserClient();
        await supabase.auth.signOut();
      } finally {
        router.replace(ROUTES.LOGIN);
        router.refresh();
      }
    });
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={isPending}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl border border-violet-200 bg-white font-semibold text-slate-700 transition-colors hover:border-violet-300 hover:bg-violet-50 hover:text-violet-900 disabled:opacity-50",
        compact ? "h-9 px-3 text-xs" : "h-10 w-full px-3.5 text-sm",
        className
      )}
    >
      {isPending ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        <LogOut className="h-4 w-4" aria-hidden="true" />
      )}
      <span>{isPending ? "Signing Out..." : "Sign Out"}</span>
    </button>
  );
}
