import type { Metadata } from "next";
import { AuthShellCard } from "@/components/auth";
import { ForgotPasswordForm } from "@/features/authentication";

export const metadata: Metadata = {
  title: "Forgot Password",
};

export default function ForgotPasswordPage() {
  return (
    <AuthShellCard
      title="Reset your password"
      description="Enter your account email and we will send you a secure password reset link."
      badgeText="Password Recovery"
    >
      <ForgotPasswordForm />
    </AuthShellCard>
  );
}
