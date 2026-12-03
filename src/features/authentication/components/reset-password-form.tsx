"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui";
import { ROUTES } from "@/constants";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { resetPasswordSchema, type ResetPasswordInput } from "../schemas";
import { AuthFormField, AuthStatusBanner } from "./auth-form-primitives";

export function ResetPasswordForm() {
  const router = useRouter();
  const [form, setForm] = useState<ResetPasswordInput>({
    password: "",
    confirmPassword: "",
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [status, setStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  function updateField<K extends keyof ResetPasswordInput>(
    key: K,
    value: string
  ) {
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

    const parsed = resetPasswordSchema.safeParse(form);
    if (!parsed.success) {
      setFieldErrors(parsed.error.flatten().fieldErrors);
      return;
    }

    startTransition(async () => {
      try {
        const supabase = createSupabaseBrowserClient();
        const { error } = await supabase.auth.updateUser({
          password: parsed.data.password,
        });

        if (error) {
          setStatus({
            type: "error",
            text: error.message || "Unable to update password.",
          });
          return;
        }

        await supabase.auth.signOut();
        router.replace(`${ROUTES.LOGIN}?reset=success`);
        router.refresh();
      } catch (err) {
        setStatus({
          type: "error",
          text:
            err instanceof Error
              ? err.message
              : "Unable to update password right now.",
        });
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {status ? <AuthStatusBanner type={status.type} message={status.text} /> : null}

      <AuthFormField
        id="password"
        label="New Password"
        type="password"
        value={form.password}
        onChange={(val) => updateField("password", val)}
        placeholder="At least 8 characters with letters & numbers"
        autoComplete="new-password"
        error={fieldErrors.password?.[0]}
        disabled={isPending}
      />

      <AuthFormField
        id="confirmPassword"
        label="Confirm New Password"
        type="password"
        value={form.confirmPassword}
        onChange={(val) => updateField("confirmPassword", val)}
        placeholder="Re-enter your new password"
        autoComplete="new-password"
        error={fieldErrors.confirmPassword?.[0]}
        disabled={isPending}
      />

      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Updating Password...</span>
          </>
        ) : (
          "Update Password"
        )}
      </Button>
    </form>
  );
}
