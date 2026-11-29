"use client";

import Link from "next/link";
import { CheckCircle2, Clock, FileText, RotateCcw } from "lucide-react";
import { currentPlacement, isLivePlacement, placementTitle, placementWeeksElapsed, type Placement, type Report } from "@/lib/api";
import { useData } from "@/lib/use-data";
import { ReportsList } from "../reports";
import { Card, StatusBadge, formatDate } from "../ui";
import { ReportGuide } from "./report-guide";

function Counter({ icon: Icon, label, value, tone }: { icon: typeof FileText; label: string; value: number; tone: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-muted px-4 py-3">
      <Icon className={`size-5 ${tone}`} />
      <span>
        <span className="block text-lg leading-6 font-bold">{value}</span>
        <span className="text-xs text-subtle">{label}</span>
      </span>
    </div>
  );
}

function PlacementReports({ placement }: { placement: Placement }) {
  const reports = useData<Report[]>(`/placements/${placement.id}/reports`);
  const list = reports.data ?? [];
  const weekly = list.filter((r) => r.type === "WEEKLY");
  // How far behind the weekly reports are.
  const missing = Math.max(0, placementWeeksElapsed(placement) - weekly.length);

  return (
    <Card
      title={placementTitle(placement)}
      description={`${placement.company.name} · ${formatDate(placement.startDate)} إلى ${formatDate(placement.endDate)}`}
      actions={<StatusBadge status={placement.verification === "VERIFIED" ? placement.status : `PLACEMENT_${placement.verification}`} />}
    >
      {placement.verification === "REJECTED" && (
        <p className="mb-5 rounded-xl bg-red-50 p-3.5 text-sm leading-6 text-red-900 dark:bg-red-500/10 dark:text-red-100">
          لم تعتمد وحدة التدريب تدريبك{placement.reviewNote ? `: ${placement.reviewNote}` : "."} رفع التقارير متوقف حتى تعدّل بيانات التدريب من <Link href="/dashboard" className="font-medium underline">نظرة عامة</Link>.
        </p>
      )}
      {placement.verification === "PENDING" && (
        <p className="mb-5 rounded-xl bg-amber-50 p-3.5 text-sm leading-6 text-amber-900 dark:bg-amber-500/10 dark:text-amber-100">
          تدريبك بانتظار تحقق وحدة التدريب من خطاب القبول، وتستطيع رفع تقاريرك من الآن.
        </p>
      )}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Counter icon={FileText} label="تقارير مرفوعة" value={list.length} tone="text-brand" />
        <Counter icon={CheckCircle2} label="معتمدة" value={list.filter((r) => r.status === "APPROVED").length} tone="text-emerald-600" />
        <Counter icon={RotateCcw} label="مُعادة للتعديل" value={list.filter((r) => r.status === "RETURNED").length} tone="text-amber-600" />
        <Counter icon={Clock} label="أسابيع بلا تقرير" value={isLivePlacement(placement) ? missing : 0} tone="text-red-600" />
      </div>
      <ReportsList placementId={placement.id} mode={isLivePlacement(placement) ? "student" : "readonly"} onChange={reports.reload} />
    </Card>
  );
}

export function TrainingReports() {
  const { data } = useData<Placement[]>("/placements");
  const placement = currentPlacement(data);

  return (
    <div className="grid grid-cols-1 items-start gap-6 2xl:grid-cols-[minmax(0,1fr)_minmax(0,30rem)]">
      <div className="min-w-0">
        {data && !placement && (
          <Card title="تقاريري">
            <p className="text-sm leading-7 text-subtle">
              تبدأ برفع التقارير بعد تسجيل تدريبك في المنصة: تلقائياً عند قبولك في فرصة عبر المنصة، أو بتسجيل قبولك بنفسك وإرفاق الخطاب إن
              قُبلت مباشرة من الجهة. إلى ذلك الحين، اقرأ الدليل لتبدأ بداية صحيحة.
            </p>
            <Link href="/dashboard" className="mt-4 inline-block text-sm font-medium text-brand hover:underline">سجّل قبولك من نظرة عامة</Link>
          </Card>
        )}
        {placement && <PlacementReports placement={placement} />}
      </div>
      <div className="2xl:sticky 2xl:top-24">
        <ReportGuide />
      </div>
    </div>
  );
}
