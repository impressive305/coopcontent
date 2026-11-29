"use client";

import { useState } from "react";
import { Check, Copy, KeyRound, Pencil, ShieldAlert, UserPlus } from "lucide-react";
import { ADMIN_PERMISSIONS, api, type AdminPermission } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useData } from "@/lib/use-data";
import { Alert, Button, Card, Drawer, Empty, Field, cx, formatDate, useAction } from "../ui";
import { useConfirm } from "../confirm-dialog";

type Staff = { id: number; name: string; email: string; isActive: boolean; adminPermissions: AdminPermission[]; mustChangePassword: boolean; createdAt: string };

const PERMISSIONS = Object.keys(ADMIN_PERMISSIONS) as AdminPermission[];

// Picking permissions. System access covers the others, so choosing it clears them.
function PermissionPicker({ value, onChange }: { value: AdminPermission[]; onChange: (v: AdminPermission[]) => void }) {
  const toggle = (p: AdminPermission) => {
    if (p === "SYSTEM") return onChange(value.includes("SYSTEM") ? [] : ["SYSTEM"]);
    const rest = value.filter((x) => x !== "SYSTEM");
    onChange(rest.includes(p) ? rest.filter((x) => x !== p) : [...rest, p]);
  };
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-sm font-medium">الصلاحيات</legend>
      {PERMISSIONS.map((p) => {
        const on = value.includes(p);
        return (
          <button
            key={p}
            type="button"
            role="checkbox"
            aria-checked={on}
            onClick={() => toggle(p)}
            className={cx("flex w-full items-start gap-3 rounded-xl border p-3.5 text-start transition", on ? "border-brand bg-brand-soft ring-4 ring-brand/10" : "border-line bg-surface hover:border-brand/40")}
          >
            <span className={cx("mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border", on ? "border-brand bg-brand text-white" : "border-line")}>{on && <Check className="size-3.5" />}</span>
            <span>
              <span className="block text-sm font-semibold">{ADMIN_PERMISSIONS[p].label}</span>
              <span className="block text-xs leading-5 text-subtle">{ADMIN_PERMISSIONS[p].text}</span>
            </span>
          </button>
        );
      })}
    </fieldset>
  );
}

// The one-time password, with what the admin should do with it.
function TemporaryPassword({ name, email, password }: { name: string; email: string; password: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => navigator.clipboard.writeText(password).then(() => setCopied(true));
  return (
    <div className="space-y-4">
      <Alert tone="green">تم. سلّم {name} بيانات الدخول التالية بطريقة آمنة (لقاء أو رسالة مباشرة)، وليس في بريد جماعي.</Alert>
      <dl className="space-y-3 rounded-2xl border border-line p-4 text-sm">
        <div><dt className="text-xs text-subtle">البريد</dt><dd dir="ltr" className="text-start font-medium">{email}</dd></div>
        <div>
          <dt className="text-xs text-subtle">كلمة المرور المؤقتة</dt>
          <dd className="mt-1 flex items-center gap-2">
            <code dir="ltr" className="flex-1 rounded-lg bg-muted px-3 py-2 text-base font-semibold tracking-wide">{password}</code>
            <Button variant="secondary" onClick={copy}>{copied ? <Check className="size-4" /> : <Copy className="size-4" />}{copied ? "نُسخت" : "نسخ"}</Button>
          </dd>
        </div>
      </dl>
      <p className="flex gap-2 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900 dark:bg-amber-500/10 dark:text-amber-100">
        <ShieldAlert className="size-4 shrink-0" />
        تظهر كلمة المرور هذه مرة واحدة فقط، ولا تُحفظ في المنصة. عند أول دخول يُطلب من الموظف اختيار كلمة مرور خاصة به قبل أي شيء آخر.
      </p>
    </div>
  );
}

function AddStaff({ onAdded }: { onAdded: () => void }) {
  const [permissions, setPermissions] = useState<AdminPermission[]>([]);
  const [result, setResult] = useState<{ name: string; email: string; password: string } | null>(null);
  const action = useAction();
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const name = String(form.get("name")).trim();
    const email = String(form.get("email")).trim();
    let created: { temporaryPassword: string } | null = null;
    await action.run(async () => { created = await api("/admin/staff", { method: "POST", body: { name, email, permissions } }); });
    if (created) { setResult({ name, email, password: (created as { temporaryPassword: string }).temporaryPassword }); onAdded(); }
  };
  if (result) return <TemporaryPassword {...result} />;
  return (
    <form onSubmit={submit} className="space-y-5">
      <Field label="اسم الموظف" name="name" required minLength={2} maxLength={120} autoComplete="off" />
      <Field label="البريد الإلكتروني" name="email" type="email" required dir="ltr" placeholder="name@university.edu.sa" autoComplete="off" hint="يدخل به الموظف إلى المنصة." />
      <PermissionPicker value={permissions} onChange={setPermissions} />
      <Alert>{action.error}</Alert>
      <Button type="submit" disabled={action.busy || permissions.length === 0} className="w-full py-3"><UserPlus className="size-4" />{action.busy ? "جارٍ الإضافة..." : "إضافة الموظف"}</Button>
    </form>
  );
}

function EditStaff({ staff, onSaved }: { staff: Staff; onSaved: () => void }) {
  const [permissions, setPermissions] = useState(staff.adminPermissions);
  const action = useAction();
  const save = () => action.run(() => api(`/admin/staff/${staff.id}`, { method: "PATCH", body: { permissions } })).then((ok) => ok && onSaved());
  return (
    <div className="space-y-5">
      <p className="text-sm text-subtle">{staff.name} · <span dir="ltr">{staff.email}</span></p>
      <PermissionPicker value={permissions} onChange={setPermissions} />
      <p className="text-xs text-subtle">يسري التغيير فوراً، حتى على الجلسة المفتوحة الآن.</p>
      <Alert>{action.error}</Alert>
      <Button disabled={action.busy || permissions.length === 0} onClick={save} className="w-full py-3">حفظ الصلاحيات</Button>
    </div>
  );
}

type Panel = { kind: "add" } | { kind: "edit"; staff: Staff } | { kind: "reset"; staff: Staff; password: string };

export function AdminStaff() {
  const { user } = useAuth();
  const staff = useData<Staff[]>("/admin/staff");
  const [panel, setPanel] = useState<Panel | null>(null);
  const action = useAction();

  const confirm = useConfirm();
  const setActive = async (s: Staff) => {
    if (s.isActive && !(await confirm({ title: `إيقاف حساب ${s.name}؟`, message: "تُنهى جلسته فوراً، ولن يتمكن من الدخول حتى تعيد تفعيل الحساب.", confirmLabel: "إيقاف الحساب", tone: "danger" }))) return;
    action.run(() => api(`/admin/staff/${s.id}`, { method: "PATCH", body: { isActive: !s.isActive } })).then((ok) => { if (ok) staff.reload(); });
  };
  const reset = async (s: Staff) => {
    if (!(await confirm({ title: `كلمة مرور مؤقتة جديدة لـ ${s.name}؟`, message: "تتوقف كلمة مروره الحالية وتُنهى جلساته المفتوحة، ثم يختار كلمة مرور جديدة عند دخوله بالمؤقتة.", confirmLabel: "إنشاء كلمة مؤقتة" }))) return;
    let password = "";
    action.run(async () => { password = (await api<{ temporaryPassword: string }>(`/admin/staff/${s.id}/reset-password`, { method: "POST" })).temporaryPassword; })
      .then((ok) => { if (ok) { staff.reload(); setPanel({ kind: "reset", staff: s, password }); } });
  };

  const list = staff.data ?? [];
  return (
    <>
      <Card
        title="الموظفون والصلاحيات"
        description="أضف موظفي وحدة التدريب ببريدهم، وحدّد ما يديره كل منهم. لا يرى الموظف ولا يصل إلا إلى ما تسمح به صلاحياته."
        actions={<Button onClick={() => setPanel({ kind: "add" })}><UserPlus className="size-4" />إضافة موظف</Button>}
      >
        <div className="grid gap-3 sm:grid-cols-3">
          {PERMISSIONS.map((p) => (
            <div key={p} className="rounded-xl bg-muted p-4">
              <p className="flex items-center justify-between text-sm font-semibold">{ADMIN_PERMISSIONS[p].label}<span className="text-xs font-normal text-subtle">{list.filter((s) => s.isActive && s.adminPermissions.includes(p)).length} نشط</span></p>
              <p className="mt-1 text-xs leading-5 text-subtle">{ADMIN_PERMISSIONS[p].text}</p>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <Alert>{staff.error || action.error}</Alert>
        {staff.data && list.length === 0 && <Empty>لا يوجد موظفون.</Empty>}
        <ul className="divide-y divide-line">
          {list.map((s) => {
            const self = s.id === user?.id;
            return (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className={cx("grid size-10 shrink-0 place-items-center rounded-full font-bold", s.isActive ? "bg-brand-soft text-brand" : "bg-muted text-subtle")}>{s.name.trim().charAt(0)}</span>
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-medium">
                      {s.name}{self && <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-subtle">أنت</span>}
                      {!s.isActive && <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] text-red-800 dark:bg-red-500/20 dark:text-red-200">موقوف</span>}
                      {s.isActive && s.mustChangePassword && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">لم يغيّر كلمة المرور المؤقتة</span>}
                    </p>
                    <p className="truncate text-xs text-subtle"><span dir="ltr">{s.email}</span> · أُضيف {formatDate(s.createdAt)}</p>
                    <p className="mt-1.5 flex flex-wrap gap-1.5">
                      {s.adminPermissions.map((p) => <span key={p} className={cx("rounded-full px-2.5 py-0.5 text-xs font-medium", p === "SYSTEM" ? "bg-brand text-white" : "bg-brand-soft text-brand")}>{ADMIN_PERMISSIONS[p].label}</span>)}
                    </p>
                  </div>
                </div>
                {self ? (
                  <span className="text-xs text-subtle">يعدّل صلاحياتك مسؤول نظام آخر</span>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" disabled={action.busy} onClick={() => setPanel({ kind: "edit", staff: s })}><Pencil className="size-4" />الصلاحيات</Button>
                    <Button variant="secondary" disabled={action.busy} onClick={() => reset(s)}><KeyRound className="size-4" />كلمة مرور مؤقتة</Button>
                    <Button variant={s.isActive ? "danger" : "secondary"} disabled={action.busy} onClick={() => setActive(s)}>{s.isActive ? "إيقاف" : "إعادة تفعيل"}</Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </Card>

      {panel && (
        <Drawer title={panel.kind === "add" ? "إضافة موظف" : panel.kind === "edit" ? "تعديل الصلاحيات" : "كلمة مرور مؤقتة جديدة"} onClose={() => setPanel(null)}>
          {panel.kind === "add" && <AddStaff onAdded={staff.reload} />}
          {panel.kind === "edit" && <EditStaff staff={panel.staff} onSaved={() => { setPanel(null); staff.reload(); }} />}
          {panel.kind === "reset" && <TemporaryPassword name={panel.staff.name} email={panel.staff.email} password={panel.password} />}
        </Drawer>
      )}
    </>
  );
}
