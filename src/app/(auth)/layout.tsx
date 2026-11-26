import type { ReactNode } from "react";
import Card from "@/components/ui/Card";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md p-8">{children}</Card>
    </div>
  );
}
