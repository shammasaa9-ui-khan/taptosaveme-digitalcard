import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { AuthShellCard } from "@/components/auth";
import { LinkButton } from "@/components/ui";
import { ROUTES } from "@/constants";
import { ResetPasswordForm } from "@/features/authentication";
import { getAuthenticatedUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Set New Password",
};

async function ResetPasswordContent() {
  const user = await getAuthenticatedUser();

  if (!user) {
    return (
      <AuthShellCard
        title="Reset link expired"
        description="Your password reset session is missing or expired. Request a new reset email below."
        badgeText="Password Recovery"
      >
        <div className="space-y-3">
          <LinkButton href={ROUTES.FORGOT_PASSWORD} className="w-full">
            Request New Reset Link
          </LinkButton>
          <p className="text-center text-xs text-slate-600">
            <Link
              href={ROUTES.LOGIN}
              className="font-semibold text-violet-700 hover:underline"
            >
              Back to Sign In
            </Link>
          </p>
        </div>
      </AuthShellCard>
    );
  }

  return (
    <AuthShellCard
      title="Set a new password"
      description={`Choose a strong new password for ${user.email}.`}
      badgeText="Password Recovery"
    >
      <ResetPasswordForm />
    </AuthShellCard>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <AuthShellCard
          title="Set a new password"
          description="Verifying your recovery session..."
          badgeText="Password Recovery"
        />
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
