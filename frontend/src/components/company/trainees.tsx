"use client";

import { useState } from "react";
import { FileText, Mail } from "lucide-react";
import { placementTitle, placementWeeksElapsed, type Placement } from "@/lib/api";
import { useData } from "@/lib/use-data";
import { ReportsList } from "../reports";
import { Alert, Button, Card, Empty, StatusBadge, cx, formatDate } from "../ui";

// Weeks of the training, for the progress bar.
const totalWeeks = (p: Placement) => Math.max(1, Math.round((new Date(p.endDate).getTime() - new Date(p.startDate).getTime()) / (7 * 24 * 60 * 60 * 1000)));

function TraineeCard({ p }: { p: Placement }) {
  const [showReports, setShowReports] = useState(false);
  const weeks = totalWeeks(p);
  const elapsed = Math.min(weeks, placementWeeksElapsed(p));
  return (
    <li className="rounded-2xl border border-line bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-soft font-bold text-brand">{p.student.user.name.trim().charAt(0)}</span>
          <div className="min-w-0">
            <p className="font-semibold">{p.student.user.name}</p>
            <p className="truncate text-sm text-subtle">{placementTitle(p)} · {p.student.major} · {p.student.university}</p>
          </div>
        </div>
        <StatusBadge status={p.status} />
      </div>
      <div className="mt-4">
        <div className="mb-1.5 flex justify-between text-xs text-subtle">
          <span>{formatDate(p.startDate)} إلى {formatDate(p.endDate)}</span>
          <span>{p.status === "ACTIVE" ? `الأسبوع ${Math.max(1, elapsed)} من ${weeks}` : `${weeks} أسبوعاً`}</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-brand" style={{ width: `${p.status === "ACTIVE" ? (elapsed / weeks) * 100 : 100}%` }} />
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4 text-sm">
        <a href={`mailto:${p.student.user.email}`} className="inline-flex items-center gap-1.5 text-brand hover:underline"><Mail className="size-4" />مراسلة</a>
        <Button variant="secondary" onClick={() => setShowReports(!showReports)}><FileText className="size-4" />{showReports ? "إخفاء التقارير" : `التقارير (${p._count.reports})`}</Button>
      </div>
      {showReports && (
        <div className="mt-4 border-t border-line pt-4">
          <p className="mb-3 text-xs text-subtle">تقارير المتدرب كما رفعها، وتراجعها وحدة التدريب.</p>
          <ReportsList placementId={p.id} mode="readonly" />
        </div>
      )}
    </li>
  );
}

export function CompanyTrainees() {
  const placements = useData<Placement[]>("/placements");
  const [tab, setTab] = useState<"ACTIVE" | "COMPLETED">("ACTIVE");
  const list = placements.data ?? [];
  const shown = list.filter((p) => p.status === tab);
  return (
    <>
      <Card title="المتدربون" description="من قبلتموهم عبر المنصة، ومن أكّدت وحدة التدريب تدريبهم لديكم.">
        <div role="tablist" className="flex flex-wrap gap-1 rounded-xl bg-muted p-1 text-sm">
          {([["ACTIVE", "يتدربون حالياً"], ["COMPLETED", "أنهوا التدريب"]] as const).map(([key, label]) => (
            <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={cx("rounded-lg px-3 py-1.5", tab === key && "bg-surface font-semibold shadow-sm")}>
              {label} ({list.filter((p) => p.status === key).length})
            </button>
          ))}
        </div>
      </Card>
      <Alert>{placements.error}</Alert>
      {placements.data && shown.length === 0 && <Card><Empty>{tab === "ACTIVE" ? "لا يوجد متدربون حالياً." : "لا يوجد متدربون أنهوا التدريب بعد."}</Empty></Card>}
      <ul className="space-y-4">{shown.map((p) => <TraineeCard key={p.id} p={p} />)}</ul>
    </>
  );
}
