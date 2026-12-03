"use client";

import { useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui";
import { ROUTES } from "@/constants";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { loginSchema, type LoginInput } from "../schemas";
import { resolvePostLoginRedirectAction } from "../services/actions";
import { AuthFormField, AuthStatusBanner } from "./auth-form-primitives";

interface LoginFormProps {
  redirectTo?: string | null;
  initialMessage?: string | null;
  initialError?: string | null;
}

export function LoginForm({
  redirectTo,
  initialMessage,
  initialError,
}: LoginFormProps) {
  const router = useRouter();
  const [form, setForm] = useState<LoginInput>({
    email: "",
    password: "",
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [status, setStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(() => {
    if (initialError) {
      return { type: "error", text: initialError };
    }
    if (initialMessage) {
      return { type: "success", text: initialMessage };
    }
    return null;
  });
  const [isPending, startTransition] = useTransition();

  function updateField<K extends keyof LoginInput>(key: K, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus(null);

    const parsed = loginSchema.safeParse(form);
    if (!parsed.success) {
      setFieldErrors(parsed.error.flatten().fieldErrors);
      return;
    }

    startTransition(async () => {
      try {
        const supabase = createSupabaseBrowserClient();
        const { error } = await supabase.auth.signInWithPassword({
          email: parsed.data.email,
          password: parsed.data.password,
        });

        if (error) {
          setStatus({
            type: "error",
            text: error.message || "Invalid email or password.",
          });
          return;
        }

        const destination = await resolvePostLoginRedirectAction(redirectTo);
        router.replace(destination);
        router.refresh();
      } catch (err) {
        setStatus({
          type: "error",
          text:
            err instanceof Error
              ? err.message
              : "Unable to sign in right now. Please try again.",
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
        value={form.email}
        onChange={(val) => updateField("email", val)}
        placeholder="you@company.com"
        autoComplete="email"
        error={fieldErrors.email?.[0]}
        disabled={isPending}
      />

      <AuthFormField
        id="password"
        label="Password"
        type="password"
        value={form.password}
        onChange={(val) => updateField("password", val)}
        placeholder="Enter your password"
        autoComplete="current-password"
        error={fieldErrors.password?.[0]}
        disabled={isPending}
      />

      <div className="flex justify-end">
        <Link
          href={ROUTES.FORGOT_PASSWORD}
          className="text-xs font-medium text-violet-700 hover:underline"
        >
          Forgot your password?
        </Link>
      </div>

      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Signing In...</span>
          </>
        ) : (
          "Sign In"
        )}
      </Button>

      <p className="text-center text-xs text-slate-600">
        Don&apos;t have an account?{" "}
        <Link
          href={ROUTES.REGISTER}
          className="font-semibold text-violet-700 hover:underline"
        >
          Create an Account
        </Link>
      </p>
    </form>
  );
}
