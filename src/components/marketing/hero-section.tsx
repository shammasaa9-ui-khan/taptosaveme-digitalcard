import { ArrowRight, Nfc, ShieldCheck, Smartphone, Sparkles } from "lucide-react";
import { ROUTES } from "@/constants";
import { Badge, LinkButton } from "@/components/ui";

export function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-violet-50/90 via-white to-white py-16 sm:py-24">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="space-y-6 lg:col-span-7">
          <Badge>
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            NFC &amp; Digital Identity Platform
          </Badge>

          <h1 className="text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">
            Share your identity with a{" "}
            <span className="bg-gradient-to-r from-violet-700 to-purple-500 bg-clip-text text-transparent">
              single tap.
            </span>
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
            TapToSaveMe connects physical NFC cards with lightning-fast public
            digital profiles—built for modern professionals, teams, and
            enterprises.
          </p>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <LinkButton href={ROUTES.FEATURES} size="lg">
              Explore Features
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LinkButton>
            <LinkButton href={ROUTES.CONTACT} variant="outline" size="lg">
              Contact Our Team
            </LinkButton>
          </div>

          <div className="grid grid-cols-3 gap-4 border-t border-violet-100 pt-6 text-xs text-slate-600 sm:text-sm">
            <div className="flex items-center gap-2">
              <Nfc className="h-4 w-4 text-violet-700" aria-hidden="true" />
              <span>NFC Ready</span>
            </div>
            <div className="flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-violet-700" aria-hidden="true" />
              <span>Mobile First</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-violet-700" aria-hidden="true" />
              <span>Role-Secured</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="relative mx-auto max-w-sm rounded-3xl bg-gradient-to-br from-violet-700 via-purple-700 to-indigo-900 p-7 text-white shadow-2xl shadow-violet-900/25">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-widest text-violet-200">
                TapToSaveMe
              </span>
              <Nfc className="h-6 w-6 text-violet-200" aria-hidden="true" />
            </div>

            <div className="mt-14 space-y-1">
              <p className="text-xs uppercase tracking-wider text-violet-200">
                Public NFC Profile URL
              </p>
              <p className="font-mono text-base font-semibold text-white">
                /card/[slug]
              </p>
            </div>

            <div className="mt-8 flex items-center justify-between border-t border-white/15 pt-4 text-xs text-violet-100">
              <span>5 Card Designs</span>
              <span>4 Package Tiers</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
