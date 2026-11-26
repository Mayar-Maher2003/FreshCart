// Form rules shared by the browser (instant feedback) and the server (the real check).
// Messages are plain language. Rules match the API: name >= 3 chars,
// password >= 6 chars, Egyptian mobile numbers only.

export type FieldErrors = Partial<Record<string, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** "+20 101 234 5678", "0101-234-5678" -> "01012345678". Returns null if not an Egyptian mobile. */
export function normalizePhone(value: string): string | null {
  let digits = value.replace(/[\s\-()]/g, "");
  if (digits.startsWith("+20")) digits = "0" + digits.slice(3);
  else if (digits.startsWith("0020")) digits = "0" + digits.slice(4);
  else if (digits.startsWith("20") && digits.length === 12) digits = "0" + digits.slice(2);
  return /^01[0125]\d{8}$/.test(digits) ? digits : null;
}

export const rules = {
  name: (v: string) => (v.trim().length >= 3 ? undefined : "Please enter your name (at least 3 letters)."),
  email: (v: string) =>
    !v.trim() ? "Please enter your email." : EMAIL.test(v.trim()) ? undefined : "Please enter a valid email, like name@example.com.",
  phone: (v: string) => (normalizePhone(v) ? undefined : "Please enter an Egyptian mobile number, like 010 1234 5678."),
  password: (v: string) => (v.length >= 6 ? undefined : "Use at least 6 characters."),
  loginPassword: (v: string) => (v ? undefined : "Please enter your password."),
  rePassword: (v: string, password: string) => (!v ? "Please confirm your password." : v === password ? undefined : "Passwords don't match."),
  code: (v: string) => (/^\d{4,8}$/.test(v.trim()) ? undefined : "Please enter the code from your email."),
};

export type SignupValues = { name: string; email: string; phone: string; password: string; rePassword: string };
export type LoginValues = { email: string; password: string };

export function validateSignup(v: SignupValues): FieldErrors {
  return clean({
    name: rules.name(v.name),
    email: rules.email(v.email),
    phone: rules.phone(v.phone),
    password: rules.password(v.password),
    rePassword: rules.rePassword(v.rePassword, v.password),
  });
}

export function validateLogin(v: LoginValues): FieldErrors {
  return clean({ email: rules.email(v.email), password: rules.loginPassword(v.password) });
}

export type AddressValues = { city: string; details: string; phone: string };

/** Delivery address for checkout. */
export function validateAddress(v: AddressValues): FieldErrors {
  return clean({
    city: v.city.trim().length >= 2 ? undefined : "Please enter your city.",
    details: v.details.trim().length >= 5 ? undefined : "Please add the street, building and apartment.",
    phone: rules.phone(v.phone),
  });
}

function clean(errors: FieldErrors): FieldErrors {
  return Object.fromEntries(Object.entries(errors).filter(([, msg]) => msg)) as FieldErrors;
}

export const hasErrors = (errors: FieldErrors) => Object.keys(errors).length > 0;

/**
 * Only allow redirects to paths on this site ("/checkout"), never to
 * another origin ("//evil.com", "https://...", "/\\evil.com").
 */
export function safeRedirect(value: string | null | undefined, fallback = "/"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (/^\/(login|signup|forgot-password)(\/|\?|$)/.test(value)) return fallback;
  return value;
}
