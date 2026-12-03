"use client";

import { useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui";
import { ROUTES } from "@/constants";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { forgotPasswordSchema } from "../schemas";
import { AuthFormField, AuthStatusBanner } from "./auth-form-primitives";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [status, setStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus(null);

    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setFieldError(parsed.error.flatten().fieldErrors.email?.[0]);
      return;
    }

    startTransition(async () => {
      try {
        const supabase = createSupabaseBrowserClient();
        const resetRedirectUrl = `${window.location.origin}${ROUTES.CALLBACK}?next=${encodeURIComponent(ROUTES.RESET_PASSWORD)}`;

        const { error } = await supabase.auth.resetPasswordForEmail(
          parsed.data.email,
          {
            redirectTo: resetRedirectUrl,
          }
        );

        if (error) {
          setStatus({
            type: "error",
            text:
              error.message ||
              "Unable to process password reset request right now.",
          });
          return;
        }

        setFieldError(undefined);
        setEmail("");
        setStatus({
          type: "success",
          text: "If an account exists for that email address, a password reset link has been sent to your inbox.",
        });
      } catch (err) {
        setStatus({
          type: "error",
          text:
            err instanceof Error
              ? err.message
              : "Unable to send password reset email right now.",
        });
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {status ? <AuthStatusBanner type={status.type} message={status.text} /> : null}

      <AuthFormField
        id="email"
        label="Email Address"
        type="email"
        value={email}
        onChange={(val) => {
          setEmail(val);
          if (fieldError) setFieldError(undefined);
        }}
        placeholder="you@company.com"
        autoComplete="email"
        error={fieldError}
        disabled={isPending}
      />

      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Sending Reset Link...</span>
          </>
        ) : (
          "Send Reset Link"
        )}
      </Button>

      <p className="text-center text-xs text-slate-600">
        Remembered your password?{" "}
        <Link
          href={ROUTES.LOGIN}
          className="font-semibold text-violet-700 hover:underline"
        >
          Back to Sign In
        </Link>
      </p>
    </form>
  );
}
