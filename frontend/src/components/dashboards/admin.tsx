"use client";

import Link from "next/link";
import {
  ArrowLeft, BadgeCheck, Briefcase, Building2, CalendarCheck, CircleCheck, ClipboardList, FileText, GraduationCap, Inbox, LifeBuoy, ShieldCheck,
  UserPlus, UserX, Users, type LucideIcon,
} from "lucide-react";
import { ADMIN_PERMISSIONS, can, type AdminPermission, type TicketSummary } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useData } from "@/lib/use-data";
import { timeAgo } from "../support/meta";
import { REVIEW_BADGES, ROLE_LABELS, type AdminCompany, type AdminUser } from "../admin/types";
import { Alert, Card, Empty, StatusBadge, cx, formatDate } from "../ui";

// Shaped by permission: each staff member receives only the numbers of what they manage.
type Stats = Partial<{
  students: number;
  users: Partial<Record<"STUDENT" | "COMPANY" | "SUPERVISOR" | "ADMIN", number>>;
  newUsers: number;
  suspended: number;
  companies: number;
  pendingCompanies: number;
  openOpportunities: number;
  applications: Partial<Record<"PENDING" | "ACCEPTED" | "REJECTED" | "WITHDRAWN", number>>;
  activePlacements: number;
  pendingPlacements: number;
  pendingReports: number;
  activePlans: number;
  openTickets: number;
}>;

type AuditEntry = { id: number; actorName: string; summary: string; createdAt: string };

// The work waiting on the team, one card per queue the staff member handles.
type Action = { permission: AdminPermission; count?: number; icon: LucideIcon; title: string; text: string; href: string; cta: string };

function ActionCard({ a }: { a: Action }) {
  const waiting = (a.count ?? 0) > 0;
  return (
    <Link href={a.href} className={cx("group flex flex-col rounded-2xl border bg-surface p-5 transition hover:shadow-sm", waiting ? "border-amber-300 dark:border-amber-500/40" : "border-line")}>
      <div className="flex items-start justify-between gap-3">
        <span className={cx("grid size-10 place-items-center rounded-xl", waiting ? "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300" : "bg-muted text-subtle")}><a.icon className="size-5" /></span>
        <span className={cx("text-3xl font-bold", !waiting && "text-subtle")}>{a.count ?? "—"}</span>
      </div>
      <p className="mt-4 font-semibold">{a.title}</p>
      <p className="mt-1 flex-1 text-xs leading-5 text-subtle">{waiting ? a.text : "لا شيء ينتظرك هنا الآن."}</p>
      <span className="mt-4 flex items-center gap-1 text-sm font-medium text-brand">{a.cta}<ArrowLeft className="size-4 transition group-hover:-translate-x-0.5" /></span>
    </Link>
  );
}

function Kpi({ icon: Icon, label, value, href }: { icon: LucideIcon; label: string; value?: number; href: string }) {
  return (
    <Link href={href} className="flex items-center gap-3 rounded-xl border border-line bg-surface p-4 transition hover:border-brand">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand"><Icon className="size-[18px]" /></span>
      <span className="min-w-0">
        <span className="block text-xl font-bold leading-6">{value ?? 0}</span>
        <span className="block truncate text-xs text-subtle">{label}</span>
      </span>
    </Link>
  );
}

const More = ({ href, label = "الكل" }: { href: string; label?: string }) => (
  <Link href={href} className="flex items-center gap-1 text-sm font-medium text-brand hover:underline">{label}<ArrowLeft className="size-4" /></Link>
);

export function AdminDashboard() {
  const { user } = useAuth();
  const system = can(user, "SYSTEM");
  const companies = can(user, "COMPANIES");
  const support = can(user, "SUPPORT");
  const stats = useData<Stats>("/admin/stats");
  // Each panel only for the staff whose permissions cover it; the API refuses the rest anyway.
  const users = useData<AdminUser[]>(system ? "/admin/users" : null);
  const requests = useData<AdminCompany[]>(companies ? "/admin/companies?status=PENDING,CONTACTED" : null);
  const tickets = useData<TicketSummary[]>(support ? "/admin/tickets?awaiting=true" : null);
  const audit = useData<AuditEntry[]>(system ? "/admin/audit?limit=6" : null);
  const s = stats.data ?? {};

  const actions = ([
    { permission: "COMPANIES", count: s.pendingCompanies, icon: Inbox, title: "طلبات تسجيل الجهات", text: "جهات سجّلت وتنتظر المراجعة والتواصل معها.", href: "/dashboard/manage/requests", cta: "مراجعة الطلبات" },
    { permission: "SUPPORT", count: s.openTickets, icon: LifeBuoy, title: "تذاكر تحتاج إجراء", text: "مستخدمون ينتظرون رداً أو تحديثاً على تذاكرهم.", href: "/dashboard/manage/tickets", cta: "فتح التذاكر" },
    { permission: "SYSTEM", count: s.pendingPlacements, icon: ShieldCheck, title: "تدريب بانتظار التحقق", text: "طلاب سجّلوا قبولهم وأرفقوا خطاب القبول.", href: "/dashboard/manage/placements", cta: "التحقق من الخطابات" },
    { permission: "SYSTEM", count: s.pendingReports, icon: FileText, title: "تقارير بانتظار المراجعة", text: "تقارير أسبوعية ونهائية رفعها المتدربون.", href: "/dashboard/manage/placements", cta: "مراجعة التقارير" },
  ] satisfies Action[]).filter((a) => can(user, a.permission));
  const waitingTotal = actions.reduce((sum, a) => sum + (a.count ?? 0), 0);

  return (
    <>
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-blue-700 to-blue-900 p-6 text-white sm:p-8">
        <div aria-hidden className="absolute -top-20 -left-10 size-72 rounded-full bg-blue-300/20 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-sm text-blue-100/80">{user?.adminPermissions?.map((p) => ADMIN_PERMISSIONS[p].label).join(" · ")}</p>
            <h2 className="mt-1 text-2xl font-bold sm:text-3xl">أهلاً، {user?.name.split(" ")[0]}</h2>
            <p className="mt-2 max-w-xl text-sm leading-7 text-blue-50/90">
              {stats.data ? (waitingTotal ? `ينتظرك ${waitingTotal} ${waitingTotal === 1 ? "إجراء" : "إجراءات"} في المهام أدناه، الأقدم أولاً في كل صفحة.` : "لا شيء ينتظرك الآن. كل الطلبات والتذاكر محدّثة.") : " "}
            </p>
          </div>
          {system && (
            <div className="flex flex-wrap gap-2">
              <Link href="/dashboard/manage/staff" className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2 text-sm font-medium ring-1 ring-white/20 hover:bg-white/15"><UserPlus className="size-4" />إضافة موظف</Link>
              <Link href="/dashboard/manage/companies" className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2 text-sm font-medium ring-1 ring-white/20 hover:bg-white/15"><Building2 className="size-4" />إضافة جهة للدليل</Link>
              <Link href="/dashboard/manage/placements" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-blue-900 hover:bg-blue-50"><GraduationCap className="size-4" />تسجيل تدريب لطالب</Link>
            </div>
          )}
        </div>
      </section>

      <Alert>{stats.error}</Alert>

      <section aria-label="ما يحتاج إلى إجراء">
        <h2 className="mb-3 text-sm font-semibold text-subtle">ما يحتاج إلى إجراء</h2>
        <div className={cx("grid gap-4 sm:grid-cols-2", actions.length > 2 && "xl:grid-cols-4")}>
          {actions.map((a) => <ActionCard key={a.title} a={a} />)}
        </div>
      </section>

      {system && (
        <section aria-label="مؤشرات المنصة">
          <h2 className="mb-3 text-sm font-semibold text-subtle">مؤشرات المنصة</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            <Kpi icon={Users} label="الطلاب" value={s.students} href="/dashboard/manage/users" />
            <Kpi icon={UserPlus} label="تسجيلات آخر 7 أيام" value={s.newUsers} href="/dashboard/manage/users" />
            <Kpi icon={BadgeCheck} label="جهات مقبولة" value={s.companies} href="/dashboard/manage/companies" />
            <Kpi icon={Briefcase} label="فرص مفتوحة" value={s.openOpportunities} href="/dashboard/manage/opportunities" />
            <Kpi icon={ClipboardList} label="طلبات تقديم قيد المراجعة" value={s.applications?.PENDING} href="/dashboard/manage/opportunities" />
            <Kpi icon={GraduationCap} label="متدربون حالياً" value={s.activePlacements} href="/dashboard/manage/placements" />
            <Kpi icon={CalendarCheck} label="خطط تدريب نشطة" value={s.activePlans} href="/dashboard/manage/users" />
            <Kpi icon={UserX} label="حسابات موقوفة" value={s.suspended} href="/dashboard/manage/users" />
          </div>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {companies && (
          <Card title="أحدث طلبات تسجيل الجهات" actions={<More href="/dashboard/manage/requests" />}>
            {requests.data?.length === 0 && <Empty>لا توجد طلبات بانتظار المراجعة.</Empty>}
            <ul className="divide-y divide-line text-sm">
              {[...(requests.data ?? [])].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).slice(0, 5).map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-medium">{c.name}<StatusBadge status={REVIEW_BADGES[c.reviewStatus]} /></p>
                    <p className="truncate text-xs text-subtle">{c.user ? `${c.user.name} · ` : "أضافها طالب · "}{c.city} · {timeAgo(c.createdAt)}</p>
                  </div>
                  <Link href="/dashboard/manage/requests" className="shrink-0 text-sm font-medium text-brand hover:underline">مراجعة</Link>
                </li>
              ))}
            </ul>
          </Card>
        )}

        {support && (
          <Card title="تذاكر تنتظر رداً" actions={<More href="/dashboard/manage/tickets" />}>
            {tickets.data?.length === 0 && <Empty>لا توجد تذاكر تنتظر إجراءً.</Empty>}
            <ul className="divide-y divide-line text-sm">
              {[...(tickets.data ?? [])].sort((a, b) => a.lastActivityAt.localeCompare(b.lastActivityAt)).slice(0, 5).map((t) => (
                <li key={t.id} className="py-3">
                  <Link href="/dashboard/manage/tickets" className="block hover:opacity-80">
                    <p className="truncate font-medium">{t.priority === "HIGH" && <span className="me-1 text-red-600">●</span>}{t.subject}</p>
                    <p className="truncate text-xs text-subtle">#{t.id} · {t.author?.name} · {timeAgo(t.lastActivityAt)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        )}

        {system && (
          <Card title="أحدث التسجيلات" actions={<More href="/dashboard/manage/users" />}>
            {users.data?.length === 0 && <Empty>لا توجد حسابات بعد.</Empty>}
            <ul className="divide-y divide-line text-sm">
              {users.data?.slice(0, 6).map((u) => (
                <li key={u.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{u.name}</span>
                    <span className="block truncate text-xs text-subtle">{ROLE_LABELS[u.role]}{u.student && ` · ${u.student.university}`}{u.company && ` · ${u.company.name}`}</span>
                  </span>
                  <span className="shrink-0 text-xs text-subtle">{formatDate(u.createdAt)}</span>
                </li>
              ))}
            </ul>
          </Card>
        )}

        {system && (
          <Card title="آخر العمليات الحساسة" actions={<More href="/dashboard/manage/audit" label="السجل كاملاً" />}>
            {audit.data?.length === 0 && <Empty>لم تُسجَّل عمليات بعد.</Empty>}
            <ol className="space-y-3 text-sm">
              {audit.data?.map((e) => (
                <li key={e.id} className="flex gap-3">
                  <CircleCheck className="mt-0.5 size-4 shrink-0 text-subtle" />
                  <span className="min-w-0">
                    <span className="block leading-6">{e.summary}</span>
                    <span className="block text-xs text-subtle">{e.actorName} · {timeAgo(e.createdAt)}</span>
                  </span>
                </li>
              ))}
            </ol>
          </Card>
        )}
      </div>
    </>
  );
}
