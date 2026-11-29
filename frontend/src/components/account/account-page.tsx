"use client";

import { ADMIN_PERMISSIONS } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { roleLabels } from "../dashboard/shell";
import { Card } from "../ui";
import { ChangePasswordForm } from "./change-password";

export function AccountPage() {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <Card title="تغيير كلمة المرور" description="بعد التغيير تُنهى جلساتك المفتوحة على الأجهزة الأخرى.">
        <div className="max-w-md"><ChangePasswordForm /></div>
      </Card>
      <Card title="حسابي">
        <dl className="space-y-3 text-sm">
          <div><dt className="text-xs text-subtle">الاسم</dt><dd className="font-medium">{user.name}</dd></div>
          <div><dt className="text-xs text-subtle">البريد</dt><dd dir="ltr" className="text-start">{user.email}</dd></div>
          <div><dt className="text-xs text-subtle">نوع الحساب</dt><dd>{roleLabels[user.role]}</dd></div>
          {user.adminPermissions && user.adminPermissions.length > 0 && (
            <div><dt className="text-xs text-subtle">الصلاحيات</dt><dd>{user.adminPermissions.map((p) => ADMIN_PERMISSIONS[p].label).join("، ")}</dd></div>
          )}
        </dl>
      </Card>
    </div>
  );
}
