"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Briefcase, Inbox, ShieldCheck, ScrollText, KeyRound, Building2, CalendarCheck, ClipboardList, FileText, GraduationCap, LayoutDashboard, LifeBuoy, LogOut, Menu, Route, UserRound, Users, X,
  type LucideIcon,
} from "lucide-react";
import { ADMIN_PERMISSIONS, can, type AdminPermission, type Role, type User } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { COUNTS_CHANGED, useData } from "@/lib/use-data";
import { ThemeToggle } from "../theme-toggle";
import { cx } from "../ui";

// `permission`: staff see an item only when they hold it (system administrators see all).
type NavItem = { href: string; label: string; description: string; icon: LucideIcon; badge?: string; permission?: AdminPermission };
type NavGroup = { title?: string; items: NavItem[] };

const supportItem: NavItem = { href: "/dashboard/support", label: "الدعم الفني", description: "تذاكرك مع فريق إدارة المنصة", icon: LifeBuoy };
const accountItem: NavItem = { href: "/dashboard/account", label: "كلمة المرور", description: "حسابك وتغيير كلمة المرور", icon: KeyRound };

const navByRole: Record<Role, NavGroup[]> = {
  STUDENT: [
    { items: [{ href: "/dashboard", label: "نظرة عامة", description: "ملخص تدريبك وخطوتك التالية", icon: LayoutDashboard }] },
    {
      title: "التدريب",
      items: [
        { href: "/dashboard/plan", label: "خطة التدريب", description: "رتّب تدريبك أسبوعاً بأسبوع وتابع إنجازك", icon: CalendarCheck },
        { href: "/dashboard/opportunities", label: "الفرص التدريبية", description: "الجهات التي تفتح التدريب التعاوني وطرق التقديم", icon: Briefcase },
        { href: "/dashboard/applications", label: "طلباتي", description: "طلباتك المقدّمة عبر المنصة وحالتها", icon: ClipboardList },
        { href: "/dashboard/reports", label: "التقارير", description: "اكتب تقاريرك وتعلّم كيف تجعلها احترافية", icon: FileText },
      ],
    },
    {
      title: "الحساب",
      items: [
        { href: "/dashboard/profile", label: "الملف الشخصي", description: "بياناتك الأكاديمية ومهاراتك", icon: UserRound },
        supportItem,
        accountItem,
      ],
    },
  ],
  // A company sees its tools once its sign-up request is approved (see navFor).
  COMPANY: [
    { items: [{ href: "/dashboard", label: "نظرة عامة", description: "ما يحتاج إلى قرارك وأرقام جهتك", icon: LayoutDashboard }] },
    {
      title: "التدريب",
      items: [
        { href: "/dashboard/company/opportunities", label: "الفرص التدريبية", description: "انشر الفرص وعدّلها وتابع المقاعد", icon: Briefcase },
        { href: "/dashboard/company/applicants", label: "المتقدمون", description: "كل من تقدّم على فرصكم، وبياناتهم وقراركم", icon: ClipboardList },
        { href: "/dashboard/company/trainees", label: "المتدربون", description: "متدربوكم الحاليون وتقاريرهم", icon: GraduationCap },
      ],
    },
    {
      title: "الحساب",
      items: [
        { href: "/dashboard/company/profile", label: "ملف الجهة", description: "البيانات والشعار كما يراها الطلاب", icon: Building2 },
        supportItem,
        accountItem,
      ],
    },
  ],
  // The supervisor role is paused (see lib/features.ts); its accounts cannot sign in.
  SUPERVISOR: [{ items: [{ href: "/dashboard", label: "طلابي وتقاريرهم", description: "", icon: LayoutDashboard }, supportItem] }],
  ADMIN: [
    { items: [{ href: "/dashboard", label: "نظرة عامة", description: "مؤشرات المنصة وما يحتاج إلى إجراء", icon: LayoutDashboard }] },
    {
      title: "الإدارة",
      items: [
        { href: "/dashboard/manage/users", label: "المستخدمون", description: "كل الحسابات المسجلة وصلاحياتها", icon: Users, permission: "SYSTEM" },
        { href: "/dashboard/manage/requests", label: "طلبات تسجيل الجهات", description: "راجع طلبات الجهات وتواصل معها ثم اقبلها أو ارفضها", icon: Inbox, permission: "COMPANIES" },
        { href: "/dashboard/manage/companies", label: "دليل الجهات", description: "الجهات التي يراها الطلاب، وعلامة الاعتماد والشعارات", icon: Building2, permission: "COMPANIES" },
        { href: "/dashboard/manage/opportunities", label: "الفرص والطلبات", description: "الفرص المنشورة على المنصة وطلبات الطلاب", icon: Briefcase, permission: "SYSTEM" },
        { href: "/dashboard/manage/placements", label: "حالات التدريب", description: "المتدربون الحاليون وتقاريرهم", icon: GraduationCap, permission: "SYSTEM" },
        { href: "/dashboard/manage/tickets", label: "تذاكر الدعم", description: "مشكلات واستفسارات المستخدمين والرد عليها", icon: LifeBuoy, permission: "SUPPORT" },
      ],
    },
    {
      title: "الفريق",
      items: [
        { href: "/dashboard/manage/staff", label: "الموظفون والصلاحيات", description: "أضف موظفين ووزّع الصلاحيات عليهم", icon: ShieldCheck, permission: "SYSTEM" },
        { href: "/dashboard/manage/audit", label: "سجل العمليات", description: "من فعل ماذا ومتى، للعمليات الحساسة", icon: ScrollText, permission: "SYSTEM" },
        accountItem,
      ],
    },
  ],
};

// The menu for this user: a company waiting for approval sees only its request and
// support; staff see the areas their permissions cover.
const navFor = (user: User): NavGroup[] => {
  if (user.role === "COMPANY" && !user.company?.verified) {
    return [{ items: [{ href: "/dashboard", label: "حالة طلب التسجيل", description: "مراحل مراجعة طلب تسجيل جهتكم", icon: LayoutDashboard }] }, { title: "الحساب", items: [supportItem, accountItem] }];
  }
  return navByRole[user.role]
    .map((g) => ({ ...g, items: g.items.filter((i) => !i.permission || can(user, i.permission)) }))
    .filter((g) => g.items.length > 0);
};

export const roleLabels: Record<Role, string> = { STUDENT: "طالب", COMPANY: "جهة تدريب", SUPERVISOR: "مشرف أكاديمي", ADMIN: "مسؤول النظام" };

const isActive = (href: string, pathname: string) => (href === "/dashboard" ? pathname === href : pathname.startsWith(href));

function Sidebar({ user, onNavigate }: { user: User; onNavigate?: () => void }) {
  const pathname = usePathname();
  const { logout } = useAuth();
  const router = useRouter();
  // The admin sees how many company sign-up requests and support tickets are waiting;
  // everyone else sees how many of their tickets have an update from the team.
  const isAdmin = user.role === "ADMIN";
  const stats = useData<{ pendingCompanies: number; openTickets: number; pendingPlacements: number }>(isAdmin ? "/admin/stats" : null);
  // An approved company sees how many applicants wait for its decision.
  const companyStats = useData<{ applications: { PENDING?: number } }>(user.role === "COMPANY" && user.company?.verified ? "/companies/me/stats" : null);
  const tickets = useData<{ unreadByUser: boolean }[]>(isAdmin ? null : "/tickets");
  const { reload: reloadStats } = stats;
  const { reload: reloadTickets } = tickets;
  const { reload: reloadCompany } = companyStats;
  useEffect(() => {
    const refresh = () => { reloadStats(); reloadTickets(); reloadCompany(); };
    window.addEventListener(COUNTS_CHANGED, refresh);
    return () => window.removeEventListener(COUNTS_CHANGED, refresh);
  }, [reloadStats, reloadTickets, reloadCompany]);
  const counts: Record<string, number | undefined> = {
    "/dashboard/manage/requests": stats.data?.pendingCompanies,
    "/dashboard/manage/tickets": stats.data?.openTickets,
    "/dashboard/manage/placements": stats.data?.pendingPlacements,
    "/dashboard/support": tickets.data?.filter((t) => t.unreadByUser).length,
    "/dashboard/company/applicants": companyStats.data?.applications.PENDING,
  };

  return (
    <div className="flex h-full flex-col bg-gradient-to-b from-[#0c2a66] to-[#06173d] text-blue-50">
      <Link href="/" className="flex items-center gap-2.5 px-5 pt-6 pb-8 text-lg font-bold" onClick={onNavigate}>
        <span className="grid size-9 place-items-center rounded-xl bg-white/10 ring-1 ring-white/15"><Route className="size-[18px]" /></span>
        CoopConnect
      </Link>
      <nav className="flex-1 space-y-6 overflow-y-auto px-3" aria-label="القائمة الرئيسية">
        {navFor(user).map((group, i) => (
          <div key={group.title ?? i}>
            {group.title && <p className="mb-2 px-3 text-[11px] font-semibold tracking-wide text-blue-200/50">{group.title}</p>}
            <ul className="space-y-1">
              {group.items.map(({ href, label, icon: Icon, badge }) => {
                const active = isActive(href, pathname);
                const count = counts[href];
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cx(
                        "relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition",
                        active ? "bg-white/10 font-semibold text-white" : "text-blue-100/75 hover:bg-white/5 hover:text-white",
                      )}
                    >
                      {active && <span aria-hidden className="absolute inset-y-2 start-0 w-1 rounded-full bg-blue-300" />}
                      <Icon className="size-[18px]" />
                      <span className="flex-1">{label}</span>
                      {badge && <span className="rounded-full bg-blue-400/20 px-2 py-0.5 text-[10px] font-semibold text-blue-100">{badge}</span>}
                      {!!count && <span aria-label={href === "/dashboard/support" ? `${count} تحديث جديد` : `${count} بانتظار الإجراء`} className="grid min-w-5 place-items-center rounded-full bg-amber-400 px-1.5 text-[11px] font-bold text-amber-950">{count}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="m-3 rounded-2xl bg-white/5 p-3 ring-1 ring-white/10">
        <div className="mb-3 flex items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-blue-400/20 text-sm font-bold text-blue-100">{user.name.trim().charAt(0)}</span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs text-blue-200/60">{user.role === "ADMIN" && user.adminPermissions?.length ? user.adminPermissions.map((p) => ADMIN_PERMISSIONS[p].label).join("، ") : roleLabels[user.role]}</p>
          </div>
        </div>
        <button
          onClick={async () => { await logout(); router.push("/login"); }}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 py-2 text-sm text-blue-100/80 transition hover:bg-white/5 hover:text-white"
        >
          <LogOut className="size-4" /> تسجيل الخروج
        </button>
      </div>
    </div>
  );
}

export function DashboardShell({ user, children }: { user: User; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const current = navFor(user).flatMap((g) => g.items).find((i) => isActive(i.href, pathname));

  return (
    <div className="min-h-full">
      {/* Desktop sidebar: fixed on the start (right) edge */}
      <aside className="fixed inset-y-0 start-0 z-30 hidden w-[17rem] lg:block">
        <Sidebar user={user} />
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button aria-label="إغلاق القائمة" className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 start-0 w-72 shadow-2xl">
            <button aria-label="إغلاق القائمة" onClick={() => setOpen(false)} className="absolute end-3 top-6 z-10 rounded-lg p-1 text-blue-100 hover:bg-white/10"><X className="size-5" /></button>
            <Sidebar user={user} onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <div className="lg:ps-[17rem]">
        <header className="sticky top-0 z-20 border-b border-line bg-background/85 backdrop-blur">
          <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-4 sm:px-8">
            <button aria-label="فتح القائمة" onClick={() => setOpen(true)} className="rounded-lg p-1.5 hover:bg-muted lg:hidden"><Menu className="size-5" /></button>
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-lg font-bold">{current?.label ?? "لوحة التحكم"}</h1>
              {current?.description && <p className="hidden truncate text-xs text-subtle sm:block">{current.description}</p>}
            </div>
            <ThemeToggle />
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-8 sm:py-8">{children}</main>
      </div>
    </div>
  );
}
