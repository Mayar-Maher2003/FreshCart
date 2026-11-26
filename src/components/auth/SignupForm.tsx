"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { signUpAction } from "@/lib/auth-actions";
import { startSession } from "@/lib/store";
import { hasErrors, rules, safeRedirect, validateSignup, type FieldErrors, type SignupValues } from "@/lib/validation";
import { AuthFooter, AuthHeader, FormMessage, PasswordInput, focusFirstError, withRedirect } from "./FormParts";

const empty: SignupValues = { name: "", email: "", phone: "", password: "", rePassword: "" };

export default function SignupForm() {
  const router = useRouter();
  const redirect = useSearchParams().get("redirect");

  const [values, setValues] = useState(empty);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  const set = (field: keyof SignupValues) => (e: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    setErrors((errs) => ({ ...errs, [field]: undefined }));
    setFormError(undefined);
  };

  // Check a field when leaving it (only once something was typed).
  const check = (field: keyof SignupValues) => () => {
    if (!values[field]) return;
    const message =
      field === "rePassword" ? rules.rePassword(values.rePassword, values.password) : rules[field](values[field]);
    setErrors((e) => ({ ...e, [field]: message }));
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;
    const errs = validateSignup(values);
    if (hasErrors(errs)) {
      setErrors(errs);
      return focusFirstError(formRef.current);
    }
    startTransition(async () => {
      const result = await signUpAction(values);
      if (!result.ok) {
        setErrors(result.errors ?? {});
        setFormError(result.formError);
        return focusFirstError(formRef.current);
      }
      startSession(result.name, "signup");
      router.replace(safeRedirect(redirect));
      router.refresh();
    });
  };

  return (
    <>
      <AuthHeader title="Create your account" subtitle="It takes a minute. Your cart comes with you." />

      <form ref={formRef} onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <FormMessage>{formError}</FormMessage>

        <Input label="Full name" name="name" autoComplete="name" value={values.name} onChange={set("name")} onBlur={check("name")} error={errors.name} />
        <Input
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          value={values.email}
          onChange={set("email")}
          onBlur={check("email")}
          error={errors.email}
        />
        <Input
          label="Mobile number"
          type="tel"
          name="phone"
          autoComplete="tel"
          inputMode="tel"
          placeholder="010 1234 5678"
          value={values.phone}
          onChange={set("phone")}
          onBlur={check("phone")}
          error={errors.phone}
        />
        <PasswordInput
          label="Password"
          name="password"
          autoComplete="new-password"
          hint="At least 6 characters."
          value={values.password}
          onChange={set("password")}
          onBlur={check("password")}
          error={errors.password}
        />
        <PasswordInput
          label="Confirm password"
          name="rePassword"
          autoComplete="new-password"
          value={values.rePassword}
          onChange={set("rePassword")}
          onBlur={check("rePassword")}
          error={errors.rePassword}
        />

        <Button type="submit" size="lg" loading={pending} className="mt-2 w-full">
          {pending ? "Creating your account…" : "Create account"}
        </Button>
      </form>

      <AuthFooter prompt="Already have an account?" label="Log in" href={withRedirect("/login", redirect)} />
    </>
  );
}
