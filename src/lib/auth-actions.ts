"use server";

// Login, signup, logout and password reset. Each validates on the server
// (never trust the browser), talks to the API, and sets/clears the cookie.

import { apiRequest, ApiError } from "./api";
import { clearSessionCookie, setSessionCookie } from "./session";
import {
  hasErrors,
  normalizePhone,
  rules,
  validateLogin,
  validateSignup,
  type FieldErrors,
  type LoginValues,
  type SignupValues,
} from "./validation";

export type AuthResult =
  | { ok: true; name: string }
  | { ok: false; errors?: FieldErrors; formError?: string };

type AuthResponse = { message: string; user: { name: string; email: string }; token: string };

/** Turn API messages into friendly, field-level text. */
function friendly(error: unknown): { errors?: FieldErrors; formError?: string } {
  if (!(error instanceof ApiError)) return { formError: "Something went wrong. Please try again." };
  const msg = error.message.toLowerCase();
  if (msg.includes("already exists")) return { errors: { email: "This email is already registered. Try logging in." } };
  if (msg.includes("incorrect email or password")) return { formError: "Wrong email or password. Please try again." };
  if (msg.includes("no user registered")) return { errors: { email: "We couldn't find an account with this email." } };
  if (msg.includes("reset code") && (msg.includes("invalid") || msg.includes("expired")))
    return { errors: { code: "That code isn't right or has expired." } };
  if (msg.includes("egypt")) return { errors: { phone: "Please enter an Egyptian mobile number, like 010 1234 5678." } };
  if (error.field) return { errors: { [error.field === "rePassword" ? "rePassword" : error.field]: error.message } };
  if (error.status >= 500 || error.status === 503) return { formError: "We couldn't reach the store. Please try again in a moment." };
  return { formError: error.message };
}

export async function signInAction(values: LoginValues): Promise<AuthResult> {
  const errors = validateLogin(values);
  if (hasErrors(errors)) return { ok: false, errors };
  try {
    const res = await apiRequest<AuthResponse>("/auth/signin", {
      method: "POST",
      body: { email: values.email.trim(), password: values.password },
    });
    await setSessionCookie(res.token);
    return { ok: true, name: res.user.name };
  } catch (error) {
    return { ok: false, ...friendly(error) };
  }
}

export async function signUpAction(values: SignupValues): Promise<AuthResult> {
  const errors = validateSignup(values);
  if (hasErrors(errors)) return { ok: false, errors };
  try {
    const res = await apiRequest<AuthResponse>("/auth/signup", {
      method: "POST",
      body: {
        name: values.name.trim(),
        email: values.email.trim(),
        phone: normalizePhone(values.phone),
        password: values.password,
        rePassword: values.rePassword,
      },
    });
    await setSessionCookie(res.token);
    return { ok: true, name: res.user.name };
  } catch (error) {
    return { ok: false, ...friendly(error) };
  }
}

export async function signOutAction(): Promise<void> {
  await clearSessionCookie();
}

/* --------------------------- Forgot password --------------------------- */

export type StepResult = { ok: true; name?: string } | { ok: false; errors?: FieldErrors; formError?: string };

export async function forgotPasswordAction(email: string): Promise<StepResult> {
  const error = rules.email(email);
  if (error) return { ok: false, errors: { email: error } };
  try {
    await apiRequest("/auth/forgotPasswords", { method: "POST", body: { email: email.trim() } });
    return { ok: true };
  } catch (e) {
    return { ok: false, ...friendly(e) };
  }
}

export async function verifyResetCodeAction(code: string): Promise<StepResult> {
  const error = rules.code(code);
  if (error) return { ok: false, errors: { code: error } };
  try {
    await apiRequest("/auth/verifyResetCode", { method: "POST", body: { resetCode: code.trim() } });
    return { ok: true };
  } catch (e) {
    const result = friendly(e);
    // Any failure at this step means the code didn't work.
    return { ok: false, errors: result.errors ?? { code: "That code isn't right or has expired." } };
  }
}

/** Sets the new password. Logs the user in if the API returns a token. */
export async function resetPasswordAction(email: string, newPassword: string, rePassword: string): Promise<StepResult> {
  const errors: FieldErrors = {};
  const p = rules.password(newPassword);
  const r = rules.rePassword(rePassword, newPassword);
  if (p) errors.password = p;
  if (r) errors.rePassword = r;
  if (hasErrors(errors)) return { ok: false, errors };
  try {
    const res = await apiRequest<{ token?: string }>("/auth/resetPassword", {
      method: "PUT",
      body: { email: email.trim(), newPassword },
    });
    if (!res.token) return { ok: true };
    await setSessionCookie(res.token);
    // Name for the welcome toast comes from the token payload.
    const payload = JSON.parse(Buffer.from(res.token.split(".")[1], "base64url").toString("utf8"));
    return { ok: true, name: typeof payload.name === "string" ? payload.name : undefined };
  } catch (e) {
    return { ok: false, ...friendly(e) };
  }
}
