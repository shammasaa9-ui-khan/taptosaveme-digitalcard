import type { Metadata } from "next";
import { Mail, MessageSquare } from "lucide-react";
import { siteConfig } from "@/config";
import { SectionHeader } from "@/components/shared";
import { Badge, SurfaceCard } from "@/components/ui";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact the TapToSaveMe Digital Card team.",
};

export default function ContactPage() {
  return (
    <section className="mx-auto max-w-4xl space-y-10 px-4 py-16 sm:px-6 lg:px-8">
      <SectionHeader
        eyebrow="Contact"
        title="Get in touch with TapToSaveMe"
        description="Have questions about NFC cards, team onboarding, or upcoming E-commerce integrations? Reach out using the details below."
      />

      <div className="grid gap-6 sm:grid-cols-2">
        <SurfaceCard className="space-y-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
            <Mail className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="text-base font-semibold text-slate-900">
            Support Email
          </h2>
          <p className="font-mono text-sm text-violet-700">
            {siteConfig.supportEmail}
          </p>
        </SurfaceCard>

        <SurfaceCard className="space-y-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
            <MessageSquare className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="text-base font-semibold text-slate-900">
            Contact Form
          </h2>
          <Badge variant="outline">Planned for Phase 2</Badge>
          <p className="text-sm text-slate-600">
            Interactive inquiry submission and ticket routing will be connected
            in the next implementation phase.
          </p>
        </SurfaceCard>
      </div>
    </section>
  );
}
