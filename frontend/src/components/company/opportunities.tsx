"use client";

import Link from "next/link";
import { useState } from "react";
import { Banknote, CalendarClock, MapPin, Pencil, Plus, Trash2, Users } from "lucide-react";
import { WORK_MODES, api, isAcceptingApplications, type Opportunity, type WorkMode } from "@/lib/api";
import { notifyCountsChanged, useData } from "@/lib/use-data";
import { Alert, Button, Card, Drawer, Empty, Field, Select, cx, formValues, formatDate, useAction } from "../ui";
import { useConfirm } from "../confirm-dialog";

const day = (iso: string) => iso.slice(0, 10);

// Publishing a new opportunity, or editing one.
function OpportunityForm({ existing, onSaved }: { existing?: Opportunity; onSaved: () => void }) {
  const action = useAction();
  const [paid, setPaid] = useState(existing?.paid ?? false);
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const v = formValues(e.currentTarget);
    const body = {
      title: v.title.trim(),
      description: v.description.trim(),
      requirements: v.requirements.trim() || null,
      major: v.major.trim(),
      city: v.city.trim(),
      workMode: v.workMode as WorkMode,
      paid,
      seats: Number(v.seats),
      durationWeeks: Number(v.durationWeeks),
      deadline: v.deadline,
    };
    const ok = await action.run(() =>
      existing ? api(`/opportunities/${existing.id}`, { method: "PATCH", body }) : api("/opportunities", { method: "POST", body }),
    );
    if (ok) onSaved();
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <Field label="مسمى الفرصة" name="title" required minLength={3} maxLength={200} defaultValue={existing?.title} placeholder="مثال: متدرب تحليل بيانات" />
      <Field label="وصف التدريب" name="description" textarea rows={5} required minLength={10} maxLength={5000} defaultValue={existing?.description} hint="ما الذي سيعمل عليه المتدرب، ومع أي فريق، وما الذي سيتعلمه." />
      <Field label="المتطلبات (اختياري)" name="requirements" textarea rows={3} maxLength={3000} defaultValue={existing?.requirements ?? ""} placeholder="مثال: معرفة أساسية بـ SQL، معدل لا يقل عن 3.5 من 5، خطاب توجيه من الجامعة" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="التخصصات المطلوبة" name="major" required minLength={2} maxLength={200} defaultValue={existing?.major} placeholder="مثال: علوم الحاسب، نظم المعلومات" />
        <Field label="المدينة" name="city" required minLength={2} maxLength={100} defaultValue={existing?.city} />
        <Select label="طبيعة العمل" name="workMode" defaultValue={existing?.workMode ?? "ONSITE"}>
          {(Object.keys(WORK_MODES) as WorkMode[]).map((m) => <option key={m} value={m}>{WORK_MODES[m]}</option>)}
        </Select>
        <Field label="آخر موعد للتقديم" name="deadline" type="date" required defaultValue={existing && day(existing.deadline)} />
        <Field label="عدد المقاعد" name="seats" type="number" min={1} max={500} required defaultValue={existing?.seats ?? 1} />
        <Field label="مدة التدريب (أسابيع)" name="durationWeeks" type="number" min={4} max={52} required defaultValue={existing?.durationWeeks ?? 24} />
      </div>
      <label className="flex items-center gap-3 rounded-xl bg-muted p-3.5 text-sm">
        <input type="checkbox" checked={paid} onChange={(e) => setPaid(e.target.checked)} className="size-4 accent-brand" />
        <span><span className="font-medium">تُصرف للمتدرب مكافأة تدريب</span><span className="block text-xs text-subtle">يراها الطلاب ضمن تفاصيل الفرصة.</span></span>
      </label>
      <Alert>{action.error}</Alert>
      <Button type="submit" disabled={action.busy} className="w-full py-3">{action.busy ? "جارٍ الحفظ..." : existing ? "حفظ التعديلات" : "نشر الفرصة"}</Button>
    </form>
  );
}

function Meta({ icon: Icon, children }: { icon: typeof MapPin; children: React.ReactNode }) {
  return <span className="inline-flex items-center gap-1.5"><Icon className="size-3.5" />{children}</span>;
}

function OpportunityCard({ o, onEdit, onChanged }: { o: Opportunity; onEdit: () => void; onChanged: () => void }) {
  const action = useAction();
  const counts = o.applicants ?? {};
  const total = Object.values(counts).reduce((a, b) => a + (b ?? 0), 0);
  const accepted = counts.ACCEPTED ?? 0;
  const pending = counts.PENDING ?? 0;
  const accepting = isAcceptingApplications(o);
  const expired = o.isOpen && !accepting;

  const toggle = () => action.run(() => api(`/opportunities/${o.id}`, { method: "PATCH", body: { isOpen: !o.isOpen } })).then((ok) => ok && onChanged());
  const confirm = useConfirm();
  const remove = async () => {
    if (!(await confirm({ title: `حذف فرصة «${o.title}»؟`, message: "تُحذف الفرصة نهائياً ولا تظهر للطلاب. لا يمكن التراجع عن ذلك.", confirmLabel: "حذف الفرصة", tone: "danger" }))) return;
    action.run(() => api(`/opportunities/${o.id}`, { method: "DELETE" })).then((ok) => ok && onChanged());
  };

  return (
    <li className="rounded-2xl border border-line bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-2">
          <p className="flex flex-wrap items-center gap-2">
            <span className="text-lg font-semibold">{o.title}</span>
            <span className={cx("rounded-full px-2.5 py-0.5 text-xs font-medium", accepting ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200" : "bg-gray-100 text-gray-700 dark:bg-white/10 dark:text-gray-200")}>
              {accepting ? "تستقبل الطلبات" : expired ? "انتهى موعد التقديم" : "مغلقة"}
            </span>
          </p>
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-subtle">
            <Meta icon={MapPin}>{o.city} · {WORK_MODES[o.workMode]}</Meta>
            <Meta icon={CalendarClock}>{o.durationWeeks} أسبوعاً · آخر موعد {formatDate(o.deadline)}</Meta>
            {o.paid && <Meta icon={Banknote}>بمكافأة</Meta>}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={onEdit}><Pencil className="size-4" />تعديل</Button>
          <Button variant="secondary" disabled={action.busy} onClick={toggle}>{o.isOpen ? "إغلاق التقديم" : "إعادة فتح"}</Button>
          {total === 0 && <Button variant="ghost" disabled={action.busy} onClick={remove} aria-label="حذف الفرصة"><Trash2 className="size-4 text-red-600" /></Button>}
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-muted p-3">
          <p className="text-xs text-subtle">المتقدمون</p>
          <p className="text-xl font-bold">{total}</p>
        </div>
        <div className={cx("rounded-xl p-3", pending ? "bg-amber-50 dark:bg-amber-500/10" : "bg-muted")}>
          <p className="text-xs text-subtle">بانتظار قراركم</p>
          <p className="text-xl font-bold">{pending}</p>
        </div>
        <div className="rounded-xl bg-muted p-3">
          <p className="flex items-center justify-between text-xs text-subtle">المقاعد المشغولة<span>{accepted} من {o.seats}</span></p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, (accepted / o.seats) * 100)}%` }} />
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <Link href={`/dashboard/company/applicants?opportunity=${o.id}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline">
          <Users className="size-4" />عرض المتقدمين{pending ? ` (${pending} بانتظار القرار)` : ""}
        </Link>
        {o.createdAt && <span className="text-xs text-subtle">نُشرت في {formatDate(o.createdAt)}</span>}
      </div>
      <div className="mt-3"><Alert>{action.error}</Alert></div>
    </li>
  );
}

export function CompanyOpportunities() {
  const opportunities = useData<Opportunity[]>("/opportunities/mine");
  // "new" for a new opportunity, or the opportunity being edited.
  const [editing, setEditing] = useState<"new" | Opportunity | null>(null);
  const [filter, setFilter] = useState<"open" | "closed" | "all">("open");
  const list = opportunities.data ?? [];
  const shown = list.filter((o) => filter === "all" || (filter === "open") === isAcceptingApplications(o));
  const changed = () => { opportunities.reload(); notifyCountsChanged(); };

  return (
    <>
      <Card
        title="الفرص التدريبية"
        description="الفرص التي تنشرونها تظهر للطلاب في صفحة جهتكم، ويتقدمون عليها عبر المنصة."
        actions={<Button onClick={() => setEditing("new")}><Plus className="size-4" />نشر فرصة جديدة</Button>}
      >
        <div role="tablist" className="flex flex-wrap gap-1 rounded-xl bg-muted p-1 text-sm">
          {([["open", "تستقبل الطلبات"], ["closed", "مغلقة أو منتهية"], ["all", "الكل"]] as const).map(([key, label]) => (
            <button key={key} role="tab" aria-selected={filter === key} onClick={() => setFilter(key)} className={cx("rounded-lg px-3 py-1.5", filter === key && "bg-surface font-semibold shadow-sm")}>
              {label} ({list.filter((o) => key === "all" || (key === "open") === isAcceptingApplications(o)).length})
            </button>
          ))}
        </div>
      </Card>

      <Alert>{opportunities.error}</Alert>
      {opportunities.data && shown.length === 0 && (
        <Card>
          <Empty>{list.length === 0 ? "لم تنشروا أي فرصة بعد. انشروا أول فرصة ليبدأ الطلاب بالتقديم." : "لا توجد فرص في هذا التبويب."}</Empty>
        </Card>
      )}
      <ul className="space-y-4">
        {shown.map((o) => <OpportunityCard key={o.id} o={o} onEdit={() => setEditing(o)} onChanged={changed} />)}
      </ul>

      {editing && (
        <Drawer title={editing === "new" ? "نشر فرصة تدريبية جديدة" : `تعديل «${editing.title}»`} onClose={() => setEditing(null)}>
          <OpportunityForm existing={editing === "new" ? undefined : editing} onSaved={() => { setEditing(null); changed(); }} />
        </Drawer>
      )}
    </>
  );
}
