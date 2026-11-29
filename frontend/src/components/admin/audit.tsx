"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { useData } from "@/lib/use-data";
import { Alert, Card, Empty, cx, inputClass } from "../ui";

type Entry = { id: number; actorId: number | null; actorName: string; action: string; targetType: string; targetId: number | null; summary: string; createdAt: string };

// Groups of actions, for the filter and the label beside each entry.
const GROUPS: { key: string; label: string; match: (action: string) => boolean; tone: string }[] = [
  { key: "staff", label: "الموظفون والصلاحيات", match: (a) => a.startsWith("staff."), tone: "bg-brand-soft text-brand" },
  { key: "accounts", label: "الحسابات وكلمات المرور", match: (a) => a.startsWith("user.") || a.startsWith("password."), tone: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200" },
  { key: "companies", label: "الجهات", match: (a) => a.startsWith("company."), tone: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200" },
  { key: "placements", label: "التدريب", match: (a) => a.startsWith("placement."), tone: "bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200" },
];

const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("ar-SA-u-ca-gregory-nu-latn", { year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export function AdminAudit() {
  const log = useData<Entry[]>("/admin/audit?limit=500");
  const [group, setGroup] = useState("");
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const shown = (log.data ?? [])
    .filter((e) => !group || GROUPS.find((g) => g.key === group)!.match(e.action))
    .filter((e) => !q || e.summary.toLowerCase().includes(q) || e.actorName.toLowerCase().includes(q));

  return (
    <>
      <Card title="سجل العمليات" description="العمليات الحساسة على المنصة: من نفّذها ومتى. لا يمكن تعديل السجل أو حذفه من المنصة.">
        <div className="space-y-3">
          <div role="tablist" className="flex flex-wrap gap-1 rounded-xl bg-muted p-1 text-sm">
            {[{ key: "", label: "الكل" }, ...GROUPS].map((g) => (
              <button key={g.key} role="tab" aria-selected={group === g.key} onClick={() => setGroup(g.key)} className={cx("rounded-lg px-3 py-1.5", group === g.key && "bg-surface font-semibold shadow-sm")}>{g.label}</button>
            ))}
          </div>
          <label className="relative block">
            <span className="sr-only">بحث</span>
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث باسم المنفّذ أو الحساب أو الجهة" className={cx(inputClass, "ps-9")} />
          </label>
        </div>
      </Card>
      <Card>
        <Alert>{log.error}</Alert>
        {log.data && shown.length === 0 && <Empty>لا توجد عمليات مسجّلة هنا.</Empty>}
        <ol className="divide-y divide-line">
          {shown.map((e) => {
            const g = GROUPS.find((x) => x.match(e.action));
            return (
              <li key={e.id} className="flex flex-wrap items-start justify-between gap-3 py-3 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="leading-6">{e.summary}</p>
                  <p className="mt-0.5 text-xs text-subtle">{e.actorName}{e.actorId === null && " (حساب محذوف)"} · {dateTime(e.createdAt)}</p>
                </div>
                {g && <span className={cx("shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium", g.tone)}>{g.label}</span>}
              </li>
            );
          })}
        </ol>
      </Card>
    </>
  );
}
