"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { signInAction } from "@/lib/auth-actions";
import { cn, focusRing } from "@/lib/cn";
import { startSession } from "@/lib/store";
import { hasErrors, rules, safeRedirect, validateLogin, type FieldErrors } from "@/lib/validation";
import { AuthFooter, AuthHeader, FormMessage, PasswordInput, focusFirstError, withRedirect } from "./FormParts";

export default function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const redirect = params.get("redirect");
  const justReset = params.get("reset") === "1";

  const [values, setValues] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  const set = (field: keyof typeof values) => (e: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    setErrors((errs) => ({ ...errs, [field]: undefined }));
    setFormError(undefined);
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;
    const errs = validateLogin(values);
    if (hasErrors(errs)) {
      setErrors(errs);
      return focusFirstError(formRef.current);
    }
    startTransition(async () => {
      const result = await signInAction(values);
      if (!result.ok) {
        setErrors(result.errors ?? {});
        setFormError(result.formError);
        return focusFirstError(formRef.current);
      }
      startSession(result.name, "login");
      router.replace(safeRedirect(redirect));
      router.refresh();
    });
  };

  return (
    <>
      <AuthHeader title="Welcome back" subtitle="Log in to check out and see your orders." />

      <form ref={formRef} onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {justReset && <FormMessage tone="info">Your password was updated. Please log in.</FormMessage>}
        <FormMessage>{formError}</FormMessage>

        <Input
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          value={values.email}
          onChange={set("email")}
          onBlur={() => values.email && setErrors((e) => ({ ...e, email: rules.email(values.email) }))}
          error={errors.email}
        />

        <div className="flex flex-col gap-1.5">
          <PasswordInput
            label="Password"
            name="password"
            autoComplete="current-password"
            value={values.password}
            onChange={set("password")}
            error={errors.password}
          />
          <Link
            href="/forgot-password"
            className={cn("self-end rounded-sm py-1 text-sm text-primary hover:text-primary-hover", focusRing)}
          >
            Forgot password?
          </Link>
        </div>

        <Button type="submit" size="lg" loading={pending} className="mt-2 w-full">
          {pending ? "Logging in…" : "Log in"}
        </Button>
      </form>

      <AuthFooter prompt="New to FreshCart?" label="Create an account" href={withRedirect("/signup", redirect)} />
    </>
  );
}
