import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShellCard } from "@/components/auth";
import { LoginForm } from "@/features/authentication";
import { getAuthenticatedUser, resolveAuthorizedRedirect } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Sign In",
};

interface LoginPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

async function LoginContent({ searchParams }: LoginPageProps) {
  const [user, params] = await Promise.all([
    getAuthenticatedUser(),
    searchParams,
  ]);

  const rawRedirect =
    typeof params.redirectTo === "string" ? params.redirectTo : null;

  if (user) {
    redirect(resolveAuthorizedRedirect(user.role, rawRedirect));
  }

  const resetMessage =
    params.reset === "success"
      ? "Your password has been updated. Sign in with your new password."
      : null;

  const callbackError =
    params.error === "callback_failed"
      ? "Your verification or reset link is invalid or has expired. Please try again."
      : null;

  return (
    <AuthShellCard
      title="Sign in to TapToSaveMe"
      description="Access your digital card workspace and manage your NFC profile."
      badgeText="Account Access"
    >
      <LoginForm
        redirectTo={rawRedirect}
        initialMessage={resetMessage}
        initialError={callbackError}
      />
    </AuthShellCard>
  );
}

export default function LoginPage(props: LoginPageProps) {
  return (
    <Suspense
      fallback={
        <AuthShellCard
          title="Sign in to TapToSaveMe"
          description="Checking your session..."
          badgeText="Account Access"
        />
      }
    >
      <LoginContent searchParams={props.searchParams} />
    </Suspense>
  );
}
