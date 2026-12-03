import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getPublicCardBySlug,
  PublicCardView,
} from "@/features/digital-cards";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isValidSlug } from "@/lib/validations";

export const metadata: Metadata = {
  title: "Digital Card",
  description: "Public TapToSaveMe NFC digital card profile.",
};

async function PublicCardContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cleanSlug = slug.trim().toLowerCase();

  if (!isValidSlug(cleanSlug)) {
    notFound();
  }

  const supabase = await createSupabaseServerClient();

  if (!supabase) {
    notFound();
  }

  const card = await getPublicCardBySlug(supabase, cleanSlug);

  if (!card) {
    notFound();
  }

  return <PublicCardView card={card} />;
}

export default function PublicCardPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-violet-50 text-sm text-violet-800">
          Loading digital card...
        </div>
      }
    >
      <PublicCardContent params={params} />
    </Suspense>
  );
}
