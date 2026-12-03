"use client";

import { useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui";
import { ROUTES } from "@/constants";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { registerSchema, type RegisterInput } from "../schemas";
import { resolvePostLoginRedirectAction } from "../services/actions";
import { AuthFormField, AuthStatusBanner } from "./auth-form-primitives";

export function RegisterForm() {
  const router = useRouter();
  const [form, setForm] = useState<RegisterInput>({
    fullName: "",
    email: "",
    password: "",
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [status, setStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  function updateField<K extends keyof RegisterInput>(key: K, value: string) {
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

    const parsed = registerSchema.safeParse(form);
    if (!parsed.success) {
      setFieldErrors(parsed.error.flatten().fieldErrors);
      return;
    }

    startTransition(async () => {
      try {
        const supabase = createSupabaseBrowserClient();
        const callbackUrl = `${window.location.origin}${ROUTES.CALLBACK}`;

        const { data, error } = await supabase.auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
          options: {
            data: {
              full_name: parsed.data.fullName,
            },
            emailRedirectTo: callbackUrl,
          },
        });

        if (error) {
          setStatus({
            type: "error",
            text: error.message || "Unable to create account.",
          });
          return;
        }

        if (data.session) {
          const destination = await resolvePostLoginRedirectAction(null);
          router.replace(destination);
          router.refresh();
          return;
        }

        setFieldErrors({});
        setForm({ fullName: "", email: "", password: "" });
        setStatus({
          type: "success",
          text: "Account created! Please check your email inbox and click the confirmation link to activate your account.",
        });
      } catch (err) {
        setStatus({
          type: "error",
          text:
            err instanceof Error
              ? err.message
              : "Unable to create account right now. Please try again.",
        });
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {status ? <AuthStatusBanner type={status.type} message={status.text} /> : null}

      <AuthFormField
        id="fullName"
        label="Full Name"
        value={form.fullName}
        onChange={(val) => updateField("fullName", val)}
        placeholder="e.g. Ayesha Perera"
        autoComplete="name"
        error={fieldErrors.fullName?.[0]}
        disabled={isPending}
      />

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
        placeholder="At least 8 characters with letters & numbers"
        autoComplete="new-password"
        error={fieldErrors.password?.[0]}
        disabled={isPending}
      />

      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Creating Account...</span>
          </>
        ) : (
          "Create Account"
        )}
      </Button>

      <p className="text-center text-xs text-slate-600">
        Already have an account?{" "}
        <Link
          href={ROUTES.LOGIN}
          className="font-semibold text-violet-700 hover:underline"
        >
          Sign In
        </Link>
      </p>
    </form>
  );
}
