import { BrandLogo } from "@/components/shared";
import { Badge, LinkButton } from "@/components/ui";
import { ROUTES } from "@/constants";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-violet-50/70 to-white px-4 text-center">
      <BrandLogo className="mb-8" />
      <Badge className="mb-3">404</Badge>
      <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
        Page not found
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600 sm:text-base">
        The page or digital card profile you requested could not be found.
      </p>
      <div className="mt-6">
        <LinkButton href={ROUTES.HOME}>Return to Home</LinkButton>
      </div>
    </main>
  );
}
