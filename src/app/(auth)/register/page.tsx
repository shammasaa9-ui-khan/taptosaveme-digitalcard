import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShellCard } from "@/components/auth";
import { ROLE_DEFAULT_REDIRECT } from "@/constants";
import { RegisterForm } from "@/features/authentication";
import { getAuthenticatedUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Register",
};

async function RegisterContent() {
  const user = await getAuthenticatedUser();

  if (user) {
    redirect(ROLE_DEFAULT_REDIRECT[user.role]);
  }

  return (
    <AuthShellCard
      title="Create your account"
      description="Register with your name and email to get started with TapToSaveMe."
      badgeText="Customer Registration"
    >
      <RegisterForm />
    </AuthShellCard>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <AuthShellCard
          title="Create your account"
          description="Checking your session..."
          badgeText="Customer Registration"
        />
      }
    >
      <RegisterContent />
    </Suspense>
  );
}
