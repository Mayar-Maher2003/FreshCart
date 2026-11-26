import type { Metadata } from "next";
import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";
import PageTransition from "@/components/motion/PageTransition";

export const metadata: Metadata = { title: "Reset password" };

export default function ForgotPasswordPage() {
  return (
    <PageTransition>
      <ForgotPasswordForm />
    </PageTransition>
  );
}
