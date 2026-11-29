"use client";

import Link from "next/link";
import { ArrowLeft, Briefcase, Check, ClipboardList, GraduationCap, Plus, Users } from "lucide-react";
import { type CompanyApplication, type CompanyProfile, type CompanyReview, type CompanyStats, type User } from "@/lib/api";
import { AccreditedBadge, CompanyLogo } from "../company-logo";
import { useData } from "@/lib/use-data";
import { Alert, Card, Empty, cx, formatDate } from "../ui";

// What a company sees until its sign-up request is approved.
function RequestStatus({ name, status }: { name: string; status: CompanyReview }) {
  if (status === "REJECTED") {
    return (
      <Card title="لم يُعتمد طلب التسجيل">
        <p className="text-sm leading-7 text-subtle">
          راجعت وحدة التدريب طلب تسجيل {name} ولم يُعتمد. للاستفسار أو لإعادة النظر، تواصلوا مع وحدة التدريب.
        </p>
      </Card>
    );
  }
  const steps = [
    { title: "استلام الطلب", text: "وصل طلبكم إلى وحدة التدريب.", done: true },
    { title: "التواصل واستكمال البيانات", text: "يتواصل معكم فريق وحدة التدريب على البريد المسجّل لاستكمال بيانات الجهة، مثل السجل التجاري.", done: status === "CONTACTED" },
    { title: "قبول الطلب", text: "بعد القبول تظهر الجهة للطلاب بعلامة «جهة معتمدة»، ويمكنكم نشر الفرص واستقبال الطلبات.", done: false },
  ];
  const current = steps.findIndex((s) => !s.done);
  return (
    <Card title="طلب التسجيل قيد المراجعة" description={`شكراً لتسجيل ${name}. هذه مراحل طلبكم:`}>
      <ol className="space-y-5">
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-4">
            <span className={cx("grid size-8 shrink-0 place-items-center rounded-full text-xs font-bold", s.done ? "bg-brand text-white" : i === current ? "bg-surface text-brand ring-2 ring-brand" : "bg-muted text-subtle")}>
              {s.done ? <Check className="size-4" /> : i + 1}
            </span>
            <span>
              <span className={cx("block text-sm font-semibold", !s.done && i !== current && "text-subtle")}>{s.title}</span>
              <span className="mt-0.5 block text-sm leading-6 text-subtle">{s.text}</span>
            </span>
          </li>
        ))}
      </ol>
    </Card>
  );
}

// What makes the directory page useful to students, in the order they look for it.
const PROFILE_CHECKS: { label: string; done: (c: CompanyProfile) => boolean }[] = [
  { label: "شعار الجهة", done: (c) => !!c.logoVersion },
  { label: "نبذة عن الجهة وبرنامج التدريب", done: (c) => !!c.description },
  { label: "بريد أو موقع للتواصل والتقديم", done: (c) => !!(c.contactEmail || c.website) },
  { label: "التخصصات التي تستقبلونها", done: (c) => c.majors.length > 0 },
];

function Tile({ icon: Icon, label, value, href, highlight }: { icon: typeof Briefcase; label: string; value: number; href: string; highlight?: boolean }) {
  return (
    <Link href={href} className={cx("rounded-2xl border bg-surface p-5 transition hover:border-brand", highlight ? "border-amber-300 dark:border-amber-500/40" : "border-line")}>
      <div className="mb-3 flex items-center justify-between">
        <span className="text-sm text-subtle">{label}</span>
        <span className={cx("grid size-9 place-items-center rounded-xl", highlight ? "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300" : "bg-brand-soft text-brand")}><Icon className="size-[18px]" /></span>
      </div>
      <p className="text-2xl font-bold">{value}</p>
    </Link>
  );
}

export function CompanyDashboard({ user }: { user: User }) {
  const approved = !!user.company?.verified;
  const stats = useData<CompanyStats>(approved ? "/companies/me/stats" : null);
  const profile = useData<CompanyProfile>(approved ? "/companies/me" : null);
  const pending = useData<CompanyApplication[]>(approved ? "/companies/me/applications?status=PENDING" : null);

  if (!approved) return <RequestStatus name={user.company?.name ?? ""} status={user.company?.reviewStatus ?? "PENDING"} />;

  const s = stats.data;
  const c = profile.data;
  const checks = c ? PROFILE_CHECKS.map((k) => ({ ...k, ok: k.done(c) })) : [];
  const missing = checks.filter((k) => !k.ok).length;
  const waiting = [...(pending.data ?? [])].sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  return (
    <>
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-blue-700 to-blue-900 p-6 text-white sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            {c?.logoVersion
              ? <CompanyLogo id={c.id} name={c.name} version={c.logoVersion} className="size-16 rounded-2xl bg-white" />
              : <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-white/15 text-2xl font-bold ring-1 ring-white/20">{user.company?.name.trim().charAt(0)}</span>}
            <div>
              <p className="text-sm text-blue-100/80">مرحباً، {user.name.split(" ")[0]}</p>
              <h2 className="mt-1 flex flex-wrap items-center gap-2 text-2xl font-bold">{user.company?.name}{c?.accredited && <span className="rounded-full bg-white px-2 py-0.5 text-sm font-normal"><AccreditedBadge /></span>}</h2>
              <p className="mt-1 text-sm text-blue-50/85">{s ? (s.applications.PENDING ? `لديكم ${s.applications.PENDING} طلبات بانتظار قراركم.` : "لا توجد طلبات تنتظر قراركم الآن.") : " "}</p>
            </div>
          </div>
          <Link href="/dashboard/company/opportunities" className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-blue-900 hover:bg-blue-50">
            <Plus className="size-4" />نشر فرصة
          </Link>
        </div>
      </section>

      <Alert>{stats.error || profile.error}</Alert>
      {s && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Tile icon={ClipboardList} label="بانتظار قراركم" value={s.applications.PENDING ?? 0} href="/dashboard/company/applicants" highlight={!!s.applications.PENDING} />
          <Tile icon={Briefcase} label="فرص تستقبل الطلبات" value={s.openOpportunities} href="/dashboard/company/opportunities" />
          <Tile icon={GraduationCap} label="متدربون حالياً" value={s.trainees} href="/dashboard/company/trainees" />
          <Tile icon={Users} label="إجمالي المتقدمين" value={Object.values(s.applications).reduce((a, b) => a + (b ?? 0), 0)} href="/dashboard/company/applicants" />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <Card
          title="طلبات بانتظار قراركم"
          description="الأقدم أولاً. افتحوا الطلب لرؤية بيانات المتقدم وخطابه."
          actions={<Link href="/dashboard/company/applicants" className="flex items-center gap-1 text-sm font-medium text-brand hover:underline">كل المتقدمين<ArrowLeft className="size-4" /></Link>}
        >
          {pending.data && waiting.length === 0 && <Empty>لا توجد طلبات بانتظار قراركم.</Empty>}
          <ul className="divide-y divide-line">
            {waiting.slice(0, 6).map((a) => (
              <li key={a.id}>
                <Link href={`/dashboard/company/applicants?opportunity=${a.opportunity.id}`} className="flex items-center gap-3 py-3 hover:opacity-80">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft text-sm font-bold text-brand">{a.student.user.name.trim().charAt(0)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{a.student.user.name} · {a.student.major}</span>
                    <span className="block truncate text-xs text-subtle">على «{a.opportunity.title}» · {formatDate(a.createdAt)}</span>
                  </span>
                  <ArrowLeft className="size-4 shrink-0 text-subtle" />
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="اكتمال ملف الجهة" description={c ? (missing ? `ينقص ${missing} من ${checks.length}. الملف المكتمل يجذب متقدمين أنسب.` : "ملفكم مكتمل ويراه الطلاب كاملاً.") : undefined}>
          <ul className="space-y-2.5 text-sm">
            {checks.map((k) => (
              <li key={k.label} className={cx("flex items-center gap-2", k.ok ? "text-emerald-700 dark:text-emerald-400" : "text-subtle")}>
                <span className={cx("grid size-5 place-items-center rounded-full", k.ok ? "bg-emerald-100 dark:bg-emerald-500/20" : "bg-muted")}>{k.ok && <Check className="size-3.5" />}</span>{k.label}
              </li>
            ))}
          </ul>
          {missing > 0 && <Link href="/dashboard/company/profile" className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline">استكمال الملف<ArrowLeft className="size-4" /></Link>}
        </Card>
      </div>
    </>
  );
}
