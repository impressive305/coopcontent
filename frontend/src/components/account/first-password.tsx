"use client";

import { LogOut, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { ChangePasswordForm } from "./change-password";

// Shown instead of the dashboard while the account still has a temporary password.
export function FirstPassword({ name }: { name: string }) {
  const { logout } = useAuth();
  const router = useRouter();
  return (
    <main className="grid min-h-screen place-items-center bg-background px-4 py-10">
      <div className="w-full max-w-md space-y-6 rounded-3xl border border-line bg-surface p-6 shadow-sm sm:p-8">
        <div className="space-y-3 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-brand-soft text-brand"><ShieldCheck className="size-6" /></span>
          <h1 className="text-xl font-bold">أهلاً {name.split(" ")[0]}، اختر كلمة مرورك</h1>
          <p className="text-sm leading-6 text-subtle">
            دخلت بكلمة مرور مؤقتة. اختر كلمة مرور خاصة بك لا يعرفها غيرك، ثم تبدأ العمل مباشرة.
          </p>
        </div>
        <ChangePasswordForm submitLabel="حفظ كلمة المرور والمتابعة" onDone={() => router.replace("/dashboard")} />
        <button type="button" onClick={async () => { await logout(); router.push("/login"); }} className="mx-auto flex items-center gap-1.5 text-sm text-subtle hover:text-foreground">
          <LogOut className="size-4" />تسجيل الخروج
        </button>
      </div>
    </main>
  );
}
