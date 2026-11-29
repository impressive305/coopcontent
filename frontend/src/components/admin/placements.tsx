"use client";

import { useState } from "react";
import { FileText, Plus, ShieldCheck } from "lucide-react";
import { api, letterUrl, placementTitle } from "@/lib/api";
import { notifyCountsChanged, useData } from "@/lib/use-data";
import { SUPERVISOR_ROLE_ENABLED } from "@/lib/features";
import { ReportsList } from "../reports";
import { Alert, Button, Card, Empty, Field, Select, StatusBadge, formValues, formatDate, inputClass, useAction } from "../ui";
import { type AdminCompany, type AdminPlacement, type AdminUser } from "./types";
import { useConfirm } from "../confirm-dialog";

type Supervisor = { id: number; name: string; _count: { supervisedUnits: number } };

const SOURCE_TEXT: Record<AdminPlacement["source"], string> = { PLATFORM: "عبر المنصة", ADMIN: "سجّله المسؤول", STUDENT: "سجّله الطالب" };

// One student-reported placement waiting for the training unit to check the letter.
function VerificationItem({ p, onDone }: { p: AdminPlacement; onDone: () => void }) {
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  const action = useAction();
  const decide = (status: "VERIFIED" | "REJECTED") =>
    action.run(() => api(`/admin/placements/${p.id}/verification`, { method: "PATCH", body: { status, note: status === "REJECTED" ? note.trim() : undefined } }))
      .then((ok) => ok && onDone());

  return (
    <li className="space-y-3 py-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="font-semibold">{p.student.user.name} <span className="font-normal text-subtle">· {placementTitle(p)}</span></p>
          <p className="flex flex-wrap items-center gap-2 text-sm">
            {p.company.name}{p.company.city && <span className="text-subtle">· {p.company.city}</span>}
            {p.company.verified === false && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">جهة جديدة أضافها الطالب</span>}
          </p>
          <p className="text-xs text-subtle">{formatDate(p.startDate)} إلى {formatDate(p.endDate)} · أُرسل {formatDate(p.createdAt)} · {p._count.reports} تقارير مرفوعة</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {p.letter ? (
            <a href={letterUrl(p.id)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-xl border border-line px-3 py-2 text-sm hover:border-brand">
              <FileText className="size-4" />خطاب القبول
            </a>
          ) : <span className="text-xs text-red-600">بلا خطاب</span>}
          <Button disabled={action.busy} onClick={() => decide("VERIFIED")}><ShieldCheck className="size-4" />تأكيد التدريب</Button>
          <Button variant="danger" disabled={action.busy} onClick={() => setRejecting(!rejecting)}>رفض</Button>
        </div>
      </div>
      {p.company.verified === false && (
        <p className="text-xs leading-5 text-subtle">الجهة ليست في الدليل بعد: تجدها في «جهات التدريب» ضمن الطلبات المفتوحة، لتستكمل بياناتها وتقرر إظهارها للطلاب.</p>
      )}
      {rejecting && (
        <div className="space-y-2 rounded-xl border border-red-200 p-3 dark:border-red-500/30">
          <label className="block text-sm">
            <span className="mb-1.5 block font-medium">سبب الرفض</span>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={1000} className={inputClass} placeholder="مثال: الخطاب غير موقّع، أو تاريخ البداية لا يطابق الخطاب." />
          </label>
          <p className="text-xs text-subtle">يظهر السبب للطالب، ويتوقف رفع تقاريره حتى يعدّل البيانات ويعيد الإرسال.</p>
          <Button variant="danger" disabled={action.busy || note.trim().length < 5} onClick={() => decide("REJECTED")}>تأكيد الرفض</Button>
        </div>
      )}
      <Alert>{action.error}</Alert>
    </li>
  );
}

const smallSelect = "rounded-lg border border-black/15 bg-transparent px-2 py-1 dark:border-white/20";

// For students who were accepted by a company outside the platform.
function RecordPlacementForm({ supervisors, onCreated }: { supervisors: Supervisor[]; onCreated: () => void }) {
  const students = useData<AdminUser[]>("/admin/users?role=STUDENT");
  const companies = useData<AdminCompany[]>("/admin/companies?verified=true");
  const action = useAction();
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const v = formValues(form);
    const body = {
      studentId: Number(v.studentId),
      companyId: Number(v.companyId),
      title: v.title,
      startDate: v.startDate,
      endDate: v.endDate,
      supervisorId: v.supervisorId ? Number(v.supervisorId) : null,
    };
    if (await action.run(() => api("/admin/placements", { method: "POST", body }))) {
      form.reset();
      onCreated();
    }
  };
  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <Select label="الطالب" name="studentId" required defaultValue="">
        <option value="" disabled>اختر الطالب</option>
        {students.data?.filter((u) => u.student).map((u) => <option key={u.id} value={u.student!.id}>{u.name} ({u.student!.universityId})</option>)}
      </Select>
      <Select label="الجهة" name="companyId" required defaultValue="">
        <option value="" disabled>اختر الجهة</option>
        {companies.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </Select>
      <div className="sm:col-span-2"><Field label="مسمّى التدريب" name="title" required minLength={2} placeholder="مثال: متدرب تحليل بيانات" /></div>
      <Field label="تاريخ البدء" name="startDate" type="date" required />
      <Field label="تاريخ الانتهاء" name="endDate" type="date" required />
      {SUPERVISOR_ROLE_ENABLED && (
        <Select label="المشرف الأكاديمي (اختياري)" name="supervisorId" defaultValue="">
          <option value="">بدون مشرف الآن</option>
          {supervisors.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </Select>
      )}
      <div className="space-y-3 sm:col-span-2">
        <Alert>{action.error}</Alert>
        <Button type="submit" disabled={action.busy}>تسجيل التدريب</Button>
      </div>
    </form>
  );
}

export function AdminPlacements() {
  const placements = useData<AdminPlacement[]>("/placements");
  const supervisors = useData<Supervisor[]>("/admin/supervisors");
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const action = useAction();
  const reload = () => { placements.reload(); supervisors.reload(); notifyCountsChanged(); };
  // Oldest first, so nobody waits longest.
  const pending = (placements.data ?? []).filter((p) => p.verification === "PENDING").sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const patch = (id: number, body: object) => action.run(() => api(`/admin/placements/${id}`, { method: "PATCH", body })).then((ok) => ok && reload());
  const confirm = useConfirm();
  const remove = async (p: AdminPlacement) => {
    if (!(await confirm({ title: `حذف تدريب ${p.student.user.name}؟`, message: "يُحذف التدريب مع تقاريره وخطاب القبول نهائياً، ولا يمكن التراجع عن ذلك.", confirmLabel: "حذف التدريب", tone: "danger" }))) return;
    action.run(() => api(`/admin/placements/${p.id}`, { method: "DELETE" })).then((ok) => { if (ok) reload(); });
  };

  return (
    <>
      {pending.length > 0 && (
        <Card
          title={<span className="flex items-center gap-2"><ShieldCheck className="size-5 text-brand" />تدريب بانتظار التحقق ({pending.length})</span>}
          description="طلاب سجّلوا قبولهم بأنفسهم. تدريبهم يعمل الآن، ولا تراه الجهة حتى تتحقق من خطاب القبول وتؤكده."
        >
          <ul className="divide-y divide-line">{pending.map((p) => <VerificationItem key={p.id} p={p} onDone={reload} />)}</ul>
        </Card>
      )}
      <Card
        title="حالات التدريب"
        actions={<Button onClick={() => setAdding(!adding)} className="flex items-center gap-2"><Plus className="size-4" />{adding ? "إغلاق" : "تسجيل تدريب لطالب"}</Button>}
      >
        <p className="mb-4 text-sm text-gray-500">تُنشأ حالة التدريب تلقائياً عند قبول الجهة لطلب عبر المنصة، أو عندما يسجّل الطالب قبوله بنفسه مع خطاب القبول (ويظهر في قائمة التحقق أعلاه). ويمكنك تسجيل تدريب لطالب يدوياً من هنا. تراجع وحدة التدريب التقارير وتعتمدها من زر «التقارير».</p>
        {adding && <div className="mb-5 rounded-xl border border-black/10 p-4 dark:border-white/10"><RecordPlacementForm supervisors={supervisors.data ?? []} onCreated={() => { setAdding(false); reload(); }} /></div>}
        <Alert>{placements.error || action.error}</Alert>
        {placements.data?.length === 0 && <Empty>لا توجد حالات تدريب بعد.</Empty>}
        {!!placements.data?.length && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-gray-500">
                <tr>
                  <th className="py-2 text-start font-medium">الطالب</th>
                  <th className="text-start font-medium">التدريب</th>
                  <th className="text-start font-medium">المدة</th>
                  <th className="text-start font-medium">الحالة</th>
                  {SUPERVISOR_ROLE_ENABLED && <th className="text-start font-medium">المشرف</th>}
                  <th />
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5 dark:divide-white/10">
                {placements.data.map((p) => (
                  <tr key={p.id} className="align-top">
                    <td className="py-2.5 font-medium">{p.student.user.name}</td>
                    <td>
                      {placementTitle(p)}
                      <span className="block text-xs text-gray-500">{p.company.name} · {SOURCE_TEXT[p.source]} · {p._count.reports} تقارير</span>
                      {p.verification !== "VERIFIED" && <span className="mt-1 inline-block"><StatusBadge status={`PLACEMENT_${p.verification}`} /></span>}
                    </td>
                    <td className="whitespace-nowrap text-xs">{formatDate(p.startDate)}<br />{formatDate(p.endDate)}</td>
                    <td>
                      <select aria-label="الحالة" value={p.status} disabled={action.busy} onChange={(e) => patch(p.id, { status: e.target.value })} className={smallSelect}>
                        <option value="ACTIVE">قيد التدريب</option>
                        <option value="COMPLETED">مكتمل</option>
                      </select>
                    </td>
                    {SUPERVISOR_ROLE_ENABLED && (
                      <td>
                        <select aria-label="المشرف" value={p.supervisor?.id ?? ""} disabled={action.busy} onChange={(e) => e.target.value && patch(p.id, { supervisorId: Number(e.target.value) })} className={smallSelect}>
                          <option value="" disabled>اختر مشرفاً</option>
                          {supervisors.data?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                      </td>
                    )}
                    <td className="whitespace-nowrap text-end">
                      <Button variant="secondary" onClick={() => setOpen(open === p.id ? null : p.id)}>{open === p.id ? "إخفاء" : "التقارير"}</Button>{" "}
                      <Button variant="danger" disabled={action.busy} onClick={() => remove(p)}>حذف</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {open !== null && (
          <div className="mt-5 border-t border-black/5 pt-5 dark:border-white/10">
            <ReportsList placementId={open} mode="reviewer" onChange={reload} />
          </div>
        )}
      </Card>
    </>
  );
}
