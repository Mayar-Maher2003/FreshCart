"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { forgotPasswordAction, resetPasswordAction, verifyResetCodeAction, type StepResult } from "@/lib/auth-actions";
import { cn, focusRing } from "@/lib/cn";
import { startSession } from "@/lib/store";
import { rules, type FieldErrors } from "@/lib/validation";
import { AuthFooter, AuthHeader, FormMessage, PasswordInput, focusFirstError } from "./FormParts";

type Step = "email" | "code" | "password";

const copy: Record<Step, { title: string; subtitle: (email: string) => string }> = {
  email: { title: "Reset your password", subtitle: () => "Enter your email and we'll send you a code." },
  code: { title: "Check your email", subtitle: (email) => `We sent a code to ${email}.` },
  password: { title: "Choose a new password", subtitle: () => "Use at least 6 characters." },
};

export default function ForgotPasswordForm() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [rePassword, setRePassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  const handle = (result: StepResult, next: () => void) => {
    if (result.ok) {
      setErrors({});
      setFormError(undefined);
      return next();
    }
    setErrors(result.errors ?? {});
    setFormError(result.formError);
    focusFirstError(formRef.current);
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;

    // Quick checks in the browser first; the server checks again.
    const local: FieldErrors =
      step === "email"
        ? { email: rules.email(email) }
        : step === "code"
          ? { code: rules.code(code) }
          : { password: rules.password(password), rePassword: rules.rePassword(rePassword, password) };
    if (Object.values(local).some(Boolean)) {
      setErrors(local);
      return focusFirstError(formRef.current);
    }

    startTransition(async () => {
      if (step === "email") handle(await forgotPasswordAction(email), () => setStep("code"));
      else if (step === "code") handle(await verifyResetCodeAction(code), () => setStep("password"));
      else {
        const result = await resetPasswordAction(email, password, rePassword);
        handle(result, () => {
          if (result.ok && result.name) {
            startSession(result.name, "login");
            router.replace("/");
            router.refresh();
          } else {
            router.replace("/login?reset=1");
          }
        });
      }
    });
  };

  const resend = () =>
    startTransition(async () => {
      const result = await forgotPasswordAction(email);
      setFormError(result.ok ? undefined : (result.formError ?? "We couldn't send a new code. Please try again."));
    });

  return (
    <>
      <AuthHeader title={copy[step].title} subtitle={copy[step].subtitle(email)} />
      <p className="sr-only" aria-live="polite">
        Step {step === "email" ? 1 : step === "code" ? 2 : 3} of 3
      </p>

      <form ref={formRef} onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <FormMessage>{formError}</FormMessage>

        {step === "email" && (
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
          />
        )}

        {step === "code" && (
          <>
            <Input
              label="Code"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              error={errors.code}
              autoFocus
            />
            <p className="text-sm text-text-muted">
              Didn&apos;t get it?{" "}
              <button
                type="button"
                onClick={resend}
                disabled={pending}
                className={cn("rounded-sm font-medium text-primary hover:text-primary-hover", focusRing)}
              >
                Send a new code
              </button>
            </p>
          </>
        )}

        {step === "password" && (
          <>
            <PasswordInput
              label="New password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
              autoFocus
            />
            <PasswordInput
              label="Confirm new password"
              autoComplete="new-password"
              value={rePassword}
              onChange={(e) => setRePassword(e.target.value)}
              error={errors.rePassword}
            />
          </>
        )}

        <Button type="submit" size="lg" loading={pending} className="mt-2 w-full">
          {step === "email" ? "Send code" : step === "code" ? "Continue" : "Save new password"}
        </Button>
      </form>

      <AuthFooter prompt="Remembered it?" label="Back to log in" href="/login" />
    </>
  );
}
