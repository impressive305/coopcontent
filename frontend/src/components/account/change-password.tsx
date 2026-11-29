"use client";

import { useState } from "react";
import { KeyRound } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { PasswordField } from "../auth-shell";
import { Alert, Button, formValues, useAction } from "../ui";

// Changing one's own password. The API starts a new session and ends the others.
export function ChangePasswordForm({ submitLabel = "تغيير كلمة المرور", onDone }: { submitLabel?: string; onDone?: () => void }) {
  const { refresh } = useAuth();
  const action = useAction();
  const [mismatch, setMismatch] = useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const v = formValues(form);
    setMismatch(v.newPassword !== v.confirm);
    if (v.newPassword !== v.confirm) return;
    const ok = await action.run(() => api("/auth/password", { method: "POST", body: { currentPassword: v.currentPassword, newPassword: v.newPassword } }));
    if (ok) {
      form.reset();
      await refresh();
      onDone?.();
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <PasswordField label="كلمة المرور الحالية" name="currentPassword" autoComplete="current-password" />
      <PasswordField label="كلمة المرور الجديدة" name="newPassword" autoComplete="new-password" showRules />
      <PasswordField label="تأكيد كلمة المرور الجديدة" name="confirm" autoComplete="new-password" />
      <Alert>{mismatch ? "كلمتا المرور الجديدتان غير متطابقتين." : action.error}</Alert>
      {action.done && !onDone && <Alert tone="green">تم تغيير كلمة المرور. أُنهيت جلساتك على الأجهزة الأخرى.</Alert>}
      <Button type="submit" disabled={action.busy} className="w-full py-3"><KeyRound className="size-4" />{action.busy ? "جارٍ الحفظ..." : submitLabel}</Button>
    </form>
  );
}
