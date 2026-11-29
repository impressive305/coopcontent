"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronDown, GraduationCap, Mail, Search } from "lucide-react";
import { DEGREES, api, type ApplicationStatus, type CompanyApplication, type Opportunity } from "@/lib/api";
import { notifyCountsChanged, useData } from "@/lib/use-data";
import { Alert, Button, Card, Empty, StatusBadge, cx, formatDate, inputClass, useAction } from "../ui";
import { useConfirm } from "../confirm-dialog";

const STATUS_TABS: [ApplicationStatus | "ALL", string][] = [
  ["PENDING", "بانتظار قراركم"],
  ["ACCEPTED", "مقبولون"],
  ["REJECTED", "مرفوضون"],
  ["WITHDRAWN", "سحبوا طلبهم"],
  ["ALL", "الكل"],
];

const today = () => new Date().toISOString().slice(0, 10);

function ApplicantCard({ a, onDecided }: { a: CompanyApplication; onDecided: () => void }) {
  const [open, setOpen] = useState(a.status === "PENDING");
  const [accepting, setAccepting] = useState(false);
  const [startDate, setStartDate] = useState(today);
  const action = useAction();
  const s = a.student;

  const confirm = useConfirm();
  const decide = async (status: "ACCEPTED" | "REJECTED") => {
    if (status === "REJECTED" && !(await confirm({ title: `رفض طلب ${s.user.name}؟`, message: "يرى المتقدم أن طلبه رُفض، ولا يمكن التراجع عن هذا القرار.", confirmLabel: "رفض الطلب", tone: "danger" }))) return;
    action.run(() => api(`/applications/${a.id}/decision`, { method: "PATCH", body: status === "ACCEPTED" ? { status, startDate } : { status } }))
      .then((ok) => ok && onDecided());
  };

  return (
    <li className="rounded-2xl border border-line bg-surface">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center gap-4 p-4 text-start">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-soft font-bold text-brand">{s.user.name.trim().charAt(0)}</span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">{s.user.name}</span>
            <StatusBadge status={a.status} />
          </span>
          <span className="mt-0.5 block truncate text-sm text-subtle">{s.major} · {s.university}{s.gpa ? ` · المعدل ${s.gpa}${s.gpaScale ? ` من ${s.gpaScale}` : ""}` : ""}</span>
          <span className="mt-0.5 block text-xs text-subtle">على «{a.opportunity.title}» · تقدّم {formatDate(a.createdAt)}</span>
        </span>
        <ChevronDown className={cx("size-5 shrink-0 text-subtle transition", open && "rotate-180")} />
      </button>

      {open && (
        <div className="space-y-4 border-t border-line p-4">
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div><dt className="text-xs text-subtle">الجامعة</dt><dd className="flex items-center gap-1.5"><GraduationCap className="size-4 text-subtle" />{s.university}</dd></div>
            <div><dt className="text-xs text-subtle">التخصص والدرجة</dt><dd>{s.major}{s.degree && ` · ${DEGREES[s.degree]}`}</dd></div>
            <div><dt className="text-xs text-subtle">المعدل</dt><dd>{s.gpa ? `${s.gpa}${s.gpaScale ? ` من ${s.gpaScale}` : ""}` : "لم يُذكر"}</dd></div>
            <div>
              <dt className="text-xs text-subtle">البريد</dt>
              <dd><a href={`mailto:${s.user.email}`} className="inline-flex items-center gap-1.5 text-brand hover:underline" dir="ltr"><Mail className="size-4" />{s.user.email}</a></dd>
            </div>
          </dl>
          {s.skills.length > 0 && (
            <div>
              <p className="mb-1.5 text-xs text-subtle">المهارات</p>
              <div className="flex flex-wrap gap-1.5">{s.skills.map((k) => <span key={k} dir="auto" className="rounded-full bg-muted px-2.5 py-0.5 text-xs">{k}</span>)}</div>
            </div>
          )}
          <div>
            <p className="mb-1.5 text-xs text-subtle">الخطاب التعريفي</p>
            {a.coverLetter
              ? <p dir="auto" className="whitespace-pre-line rounded-xl bg-muted p-3 text-sm leading-7">{a.coverLetter}</p>
              : <p className="text-sm text-subtle">لم يرفق المتقدم خطاباً.</p>}
          </div>

          {a.status === "PENDING" && (
            <div className="space-y-3 border-t border-line pt-4">
              {accepting ? (
                <div className="flex flex-wrap items-end gap-3 rounded-xl bg-emerald-50 p-3 dark:bg-emerald-500/10">
                  <label className="text-sm">
                    <span className="mb-1 block font-medium">تاريخ بدء التدريب</span>
                    <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={cx(inputClass, "w-44")} />
                  </label>
                  <Button disabled={action.busy || !startDate} onClick={() => decide("ACCEPTED")}>تأكيد القبول</Button>
                  <Button variant="ghost" onClick={() => setAccepting(false)}>إلغاء</Button>
                  <p className="w-full text-xs text-subtle">يُسجَّل تدريب الطالب لديكم تلقائياً، وتُسحب طلباته الأخرى المعلّقة.</p>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <Button onClick={() => setAccepting(true)}>قبول</Button>
                  <Button variant="danger" disabled={action.busy} onClick={() => decide("REJECTED")}>رفض</Button>
                </div>
              )}
              <Alert>{action.error}</Alert>
            </div>
          )}
          {a.decidedAt && a.status !== "PENDING" && <p className="text-xs text-subtle">القرار في {formatDate(a.decidedAt)}</p>}
        </div>
      )}
    </li>
  );
}

export function CompanyApplicants() {
  const params = useSearchParams();
  const [opportunity, setOpportunity] = useState(params.get("opportunity") ?? "");
  const [status, setStatus] = useState<ApplicationStatus | "ALL">("PENDING");
  const [query, setQuery] = useState("");
  const applications = useData<CompanyApplication[]>("/companies/me/applications");
  const opportunities = useData<Opportunity[]>("/opportunities/mine");
  const changed = () => { applications.reload(); opportunities.reload(); notifyCountsChanged(); };

  const all = (applications.data ?? []).filter((a) => !opportunity || String(a.opportunity.id) === opportunity);
  const q = query.trim().toLowerCase();
  const shown = all
    .filter((a) => status === "ALL" || a.status === status)
    .filter((a) => !q || [a.student.user.name, a.student.major, a.student.university, ...a.student.skills].some((t) => t.toLowerCase().includes(q)))
    // Waiting ones oldest first, so nobody is left waiting longest.
    .sort((a, b) => (status === "PENDING" ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt)));
  const count = (s: ApplicationStatus | "ALL") => all.filter((a) => s === "ALL" || a.status === s).length;

  return (
    <>
      <Card title="المتقدمون" description="كل من تقدّم على فرصكم عبر المنصة. افتحوا الطلب لرؤية بيانات المتقدم وخطابه، ثم اتخذوا قراركم.">
        <div className="space-y-3">
          <div role="tablist" className="flex flex-wrap gap-1 rounded-xl bg-muted p-1 text-sm">
            {STATUS_TABS.map(([key, label]) => (
              <button key={key} role="tab" aria-selected={status === key} onClick={() => setStatus(key)} className={cx("flex items-center gap-1.5 rounded-lg px-3 py-1.5", status === key && "bg-surface font-semibold shadow-sm")}>
                {label}
                <span className={cx("rounded-full px-1.5 text-[11px] font-bold", key === "PENDING" && count(key) ? "bg-amber-400 text-amber-950" : "bg-line")}>{count(key)}</span>
              </button>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-[1fr_16rem]">
            <label className="relative block">
              <span className="sr-only">بحث</span>
              <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث بالاسم أو التخصص أو الجامعة أو مهارة" className={cx(inputClass, "ps-9")} />
            </label>
            <select aria-label="الفرصة" value={opportunity} onChange={(e) => setOpportunity(e.target.value)} className={inputClass}>
              <option value="">كل الفرص</option>
              {opportunities.data?.map((o) => <option key={o.id} value={o.id}>{o.title}</option>)}
            </select>
          </div>
        </div>
      </Card>

      <Alert>{applications.error}</Alert>
      {applications.data && shown.length === 0 && (
        <Card><Empty>{applications.data.length === 0 ? "لم يتقدّم أحد على فرصكم بعد." : status === "PENDING" ? "لا توجد طلبات بانتظار قراركم." : "لا توجد طلبات هنا."}</Empty></Card>
      )}
      <ul className="space-y-3">
        {shown.map((a) => <ApplicantCard key={a.id} a={a} onDecided={changed} />)}
      </ul>
    </>
  );
}
