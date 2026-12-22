"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Sparkles } from "lucide-react";
import type { z } from "zod";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { loginSchema } from "@/lib/validation/profile";
import { safeNextPath } from "@/lib/safe-next";
import { FormField, PasswordField } from "./form-field";
import { useT } from "@/lib/i18n/client";

type Values = z.input<typeof loginSchema>;

/** `demo`: the public demo account (backend docs/DEMO_ACCOUNT.md); its credentials are pre-filled so visitors can sign in with one click. */
export function LoginForm({ demo = null }: { demo?: { email: string; password: string } | null }) {
  const router = useRouter();
  const t = useT();
  const params = useSearchParams();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register, handleSubmit, formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(loginSchema), defaultValues: { email: demo?.email ?? "", password: demo?.password ?? "" } });

  async function onSubmit(values: Values) {
    setFormError(null);
    const parsed = loginSchema.parse(values);
    const { error } = await authClient.signIn.email({ email: parsed.email, password: parsed.password });
    if (error) {
      if (error.status === 403) {
        setFormError(t("Please verify your email address first. We've sent you a fresh verification link."));
      } else if (error.status === 429) {
        setFormError(t("Too many attempts. Please wait a minute and try again."));
      } else {
        // Same message for unknown email and wrong password (no account enumeration).
        setFormError(t("Incorrect email or password."));
      }
      return;
    }
    router.replace(safeNextPath(params.get("next")));
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4" aria-label={t("Sign in")}>
      {params.get("reset") === "1" && (
        <Alert><AlertDescription>{t("Your password was updated. Sign in with the new password.")}</AlertDescription></Alert>
      )}
      {demo && (
        <div className="flex items-start gap-2.5 rounded-xl border border-primary/30 bg-primary/5 px-3.5 py-3 text-sm" data-testid="demo-account-note">
          <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          <p>
            <span className="font-medium">{t("Demo account filled in")}</span>{" "}
            <span className="text-muted-foreground">{t("Just press Sign in to try StudyForge. Email: {email} · Password: {password}", { email: demo.email, password: demo.password })}</span>
          </p>
        </div>
      )}
      {formError && (
        <Alert variant="destructive" role="alert"><AlertDescription>{formError}</AlertDescription></Alert>
      )}
      <FormField label={t("Email")} type="email" autoComplete="email" inputMode="email" error={errors.email?.message} {...register("email")} />
      <PasswordField label={t("Password")} autoComplete="current-password" error={errors.password?.message} {...register("password")} />
      <div className="flex justify-end">
        <Link href="/forgot-password" className="text-sm font-medium text-primary hover:underline">{t("Forgot password?")}</Link>
      </div>
      <Button type="submit" className="h-10 w-full rounded-xl" disabled={isSubmitting}>
        {isSubmitting && <Loader2 className="animate-spin" aria-hidden />} {t("Sign in")}
      </Button>
    </form>
  );
}
