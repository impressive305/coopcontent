"use client";

import { useState } from "react";
import { Building2, Clock, GraduationCap, Mail, MapPin, Search } from "lucide-react";
import type { CompanyReview } from "@/lib/api";
import { notifyCountsChanged, useData } from "@/lib/use-data";
import { timeAgo } from "../support/meta";
import { Alert, Button, Card, Empty, StatusBadge, cx, formatDate, inputClass } from "../ui";
import { CompanyRequest } from "./company-request";
import { REVIEW_BADGES, type AdminCompany } from "./types";

// What the unit completes before approving, as in the review panel.
const CHECKS: ((c: AdminCompany) => boolean)[] = [
  (c) => !!c.crNumber,
  (c) => !!c.description,
  (c) => !!(c.contactEmail || c.website),
  (c) => c.majors.length > 0,
];

const TABS: { key: CompanyReview; label: string; hint: string }[] = [
  { key: "PENDING", label: "جديدة", hint: "لم يُتواصل معها بعد" },
  { key: "CONTACTED", label: "تم التواصل", hint: "بانتظار استكمال البيانات" },
  { key: "APPROVED", label: "مقبولة", hint: "ظاهرة للطلاب" },
  { key: "REJECTED", label: "مرفوضة", hint: "" },
];

// Days since the request came in; requests waiting long are flagged.
const waitingDays = (iso: string) => Math.floor((Date.now() - new Date(iso).getTime()) / (24 * 60 * 60 * 1000));

function RequestCard({ c, onOpen }: { c: AdminCompany; onOpen: () => void }) {
  const done = CHECKS.filter((check) => check(c)).length;
  const open = c.reviewStatus === "PENDING" || c.reviewStatus === "CONTACTED";
  const days = waitingDays(c.createdAt);
  // A student added it when reporting their placement; it has no account of its own.
  const fromStudent = !c.user;
  return (
    <li className="rounded-2xl border border-line bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><Building2 className="size-5" /></span>
          <div className="min-w-0 space-y-1">
            <p className="flex flex-wrap items-center gap-2 font-semibold">
              {c.name}
              <StatusBadge status={REVIEW_BADGES[c.reviewStatus]} />
              {fromStudent && <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-medium text-sky-800 dark:bg-sky-500/20 dark:text-sky-200"><GraduationCap className="size-3" />أضافها طالب</span>}
            </p>
            <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-subtle">
              <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{c.city} · {c.sector}</span>
              {c.user && <span className="inline-flex items-center gap-1"><Mail className="size-3.5" />{c.user.name} · <span dir="ltr">{c.user.email}</span></span>}
            </p>
          </div>
        </div>
        <Button onClick={onOpen}>{open ? "مراجعة الطلب" : "عرض الطلب والسجل"}</Button>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line pt-3 text-xs text-subtle">
        <span className={cx("inline-flex items-center gap-1", open && days >= 3 && "font-medium text-amber-700 dark:text-amber-300")}>
          <Clock className="size-3.5" />قُدّم {formatDate(c.createdAt)} ({timeAgo(c.createdAt)})
        </span>
        <span className="inline-flex items-center gap-2">
          البيانات المستكملة {done} من {CHECKS.length}
          <span className="h-1.5 w-20 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-brand" style={{ width: `${(done / CHECKS.length) * 100}%` }} /></span>
        </span>
        {c.reviewedAt && !open && <span>القرار {formatDate(c.reviewedAt)}</span>}
      </div>
    </li>
  );
}

export function AdminRequests() {
  const companies = useData<AdminCompany[]>("/admin/companies");
  const [tab, setTab] = useState<CompanyReview>("PENDING");
  const [query, setQuery] = useState("");
  const [reviewing, setReviewing] = useState<number | null>(null);
  const changed = () => { companies.reload(); notifyCountsChanged(); };

  // Requests are companies that registered or were added for review; the admin's own
  // directory additions were approved when added and have no request behind them.
  const requests = (companies.data ?? []).filter((c) => c.user || c.reviewStatus !== "APPROVED");
  const q = query.trim().toLowerCase();
  const shown = requests
    .filter((c) => c.reviewStatus === tab)
    .filter((c) => !q || [c.name, c.city, c.sector, c.user?.name ?? "", c.user?.email ?? ""].some((t) => t.toLowerCase().includes(q)))
    // Open requests oldest first, so the longest wait is handled first; decided ones newest first.
    .sort((a, b) => (tab === "PENDING" || tab === "CONTACTED" ? a.createdAt.localeCompare(b.createdAt) : (b.reviewedAt ?? b.createdAt).localeCompare(a.reviewedAt ?? a.createdAt)));
  const count = (s: CompanyReview) => requests.filter((c) => c.reviewStatus === s).length;

  return (
    <>
      <Card
        title="طلبات تسجيل الجهات"
        description="تسجّل الجهة باسم مسؤول التدريب وبريده واسمها ومدينتها وقطاعها. راجع الطلب، وتواصل مع المسؤول خارج المنصة، واستكمل البيانات، ثم اقبله أو ارفضه."
      >
        <div className="space-y-3">
          <div role="tablist" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {TABS.map(({ key, label, hint }) => (
              <button
                key={key}
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className={cx("rounded-xl border p-3 text-start transition", tab === key ? "border-brand bg-brand-soft" : "border-line bg-surface hover:border-brand/40")}
              >
                <span className="flex items-center justify-between text-sm font-semibold">{label}<span className={cx("rounded-full px-2 text-xs", key === "PENDING" && count(key) ? "bg-amber-400 text-amber-950" : "bg-muted")}>{count(key)}</span></span>
                {hint && <span className="mt-0.5 block text-xs text-subtle">{hint}</span>}
              </button>
            ))}
          </div>
          <label className="relative block">
            <span className="sr-only">بحث</span>
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث باسم الجهة أو المدينة أو مسؤول التدريب أو بريده" className={cx(inputClass, "ps-9")} />
          </label>
        </div>
      </Card>

      <Alert>{companies.error}</Alert>
      {companies.data && shown.length === 0 && (
        <Card><Empty>{tab === "PENDING" ? "لا توجد طلبات جديدة. أحسنت!" : tab === "CONTACTED" ? "لا توجد طلبات بانتظار استكمال البيانات." : "لا توجد طلبات هنا."}</Empty></Card>
      )}
      <ul className="space-y-3">{shown.map((c) => <RequestCard key={c.id} c={c} onOpen={() => setReviewing(c.id)} />)}</ul>

      {reviewing !== null && <CompanyRequest id={reviewing} onChanged={changed} onClose={() => setReviewing(null)} />}
    </>
  );
}
