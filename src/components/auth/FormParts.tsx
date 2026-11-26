"use client";

import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { useState, type ComponentProps, type ReactNode } from "react";
import Input from "@/components/ui/Input";
import { cn, focusRing } from "@/lib/cn";

/** Password field with a show/hide toggle. */
export function PasswordInput(props: Omit<ComponentProps<typeof Input>, "type" | "trailing">) {
  const [visible, setVisible] = useState(false);
  return (
    <Input
      {...props}
      type={visible ? "text" : "password"}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className={cn("flex size-9 items-center justify-center rounded-md text-text-muted hover:text-primary", focusRing)}
        >
          {visible ? <EyeOff aria-hidden="true" className="size-4.5" /> : <Eye aria-hidden="true" className="size-4.5" />}
        </button>
      }
    />
  );
}

/** Form-level message (e.g. wrong password). Announced to screen readers. */
export function FormMessage({ children, tone = "error" }: { children?: ReactNode; tone?: "error" | "info" }) {
  if (!children) return null;
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "rounded-md px-3 py-2.5 text-sm",
        tone === "error" ? "bg-danger/10 text-danger" : "bg-sage-light text-text",
      )}
    >
      {children}
    </p>
  );
}

export function AuthHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-6 flex flex-col gap-1.5 text-center">
      <h1 className="text-3xl">{title}</h1>
      {subtitle && <p className="text-sm text-text-muted">{subtitle}</p>}
    </div>
  );
}

export function AuthFooter({ prompt, label, href }: { prompt: string; label: string; href: string }) {
  return (
    <p className="mt-6 text-center text-sm text-text-muted">
      {prompt}{" "}
      <Link href={href} className={cn("rounded-sm font-medium text-primary hover:text-primary-hover", focusRing)}>
        {label}
      </Link>
    </p>
  );
}

/** Move focus to the first invalid field after a failed submit. */
export function focusFirstError(form: HTMLFormElement | null) {
  requestAnimationFrame(() => {
    form?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  });
}

/** Build a link to another auth page that keeps ?redirect=. */
export function withRedirect(path: string, redirect: string | null) {
  return redirect ? `${path}?redirect=${encodeURIComponent(redirect)}` : path;
}
