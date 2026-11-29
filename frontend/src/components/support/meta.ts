import { Briefcase, Bug, CalendarCheck, CircleHelp, FileText, KeyRound, MessagesSquare, type LucideIcon } from "lucide-react";
import type { Role, TicketCategory, TicketStatus } from "@/lib/api";

type CategoryMeta = {
  label: string;
  icon: LucideIcon;
  // Who can pick it when opening a ticket (any category can still be shown).
  roles: Role[];
  // What to try first, so a student is not left waiting for something they can fix now.
  tips: { text: string; href?: string; link?: string; roles?: Role[] }[];
  // Prompts the details the team needs to answer on the first reply.
  placeholder: string;
};

const ALL: Role[] = ["STUDENT", "COMPANY", "SUPERVISOR"];

export const CATEGORIES: Record<TicketCategory, CategoryMeta> = {
  ACCOUNT: {
    label: "الحساب وتسجيل الدخول",
    icon: KeyRound,
    roles: ALL,
    tips: [
      { text: "بياناتك الأكاديمية ومهاراتك تعدّلها بنفسك من الملف الشخصي.", href: "/dashboard/profile", link: "الملف الشخصي", roles: ["STUDENT"] },
      { text: "بيانات الجهة وشعارها تعدّلها من لوحة الجهة بعد قبول طلب التسجيل.", href: "/dashboard", link: "لوحة الجهة", roles: ["COMPANY"] },
      { text: "لتغيير البريد المسجّل أو إعادة تعيين كلمة المرور، اكتب لنا هنا ونتولى ذلك." },
    ],
    placeholder: "ما الذي تريد تغييره في حسابك؟ لا تكتب كلمة المرور أبداً.",
  },
  PLAN: {
    label: "خطة التدريب",
    icon: CalendarCheck,
    roles: ["STUDENT"],
    tips: [
      { text: "تستطيع تعديل أي أسبوع، وإضافة المهام أو حذفها، وتغيير المدة والساعات بنفسك.", href: "/dashboard/plan", link: "خطة التدريب" },
      { text: "إذا لم تناسبك الخطة المقترحة، أنشئ خطة جديدة يدوياً أو بالمساعد الذكي." },
    ],
    placeholder: "مثال: أريد خطة تناسب تدريبي في قسم الشبكات بدوام 30 ساعة أسبوعياً، ولا أعرف كيف أعدّل المهام.",
  },
  OPPORTUNITIES: {
    label: "الفرص والتقديم",
    icon: Briefcase,
    roles: ALL,
    tips: [
      { text: "أغلب الجهات يكون التقديم فيها عبر موقعها أو بريدها الموضّح في صفحة الجهة.", href: "/dashboard/opportunities", link: "الفرص التدريبية", roles: ["STUDENT"] },
      { text: "حالة طلباتك المقدّمة عبر المنصة تجدها في صفحة طلباتي.", href: "/dashboard/applications", link: "طلباتي", roles: ["STUDENT"] },
      { text: "تنشر الفرص وتراجع المتقدمين من لوحة الجهة بعد قبول طلب التسجيل.", href: "/dashboard", link: "لوحة الجهة", roles: ["COMPANY"] },
    ],
    placeholder: "اذكر اسم الجهة أو الفرصة، وما الذي تحتاجه بالضبط.",
  },
  REPORTS: {
    label: "التقارير",
    icon: FileText,
    roles: ["STUDENT"],
    tips: [{ text: "دليل كتابة التقارير الأسبوعية والنهائية مع أمثلة موجود في صفحة التقارير.", href: "/dashboard/reports", link: "التقارير" }],
    placeholder: "اذكر رقم الأسبوع أو نوع التقرير، وما المشكلة أو السؤال.",
  },
  TECHNICAL: {
    label: "مشكلة تقنية",
    icon: Bug,
    roles: ALL,
    tips: [
      { text: "حدّث الصفحة، أو سجّل الخروج ثم الدخول مرة أخرى؛ هذا يحل أغلب المشكلات المؤقتة." },
      { text: "إن استمرت، اذكر الصفحة والجهاز والمتصفح ونص الخطأ كما ظهر لك." },
    ],
    placeholder: "في أي صفحة كنت؟ ماذا فعلت؟ ماذا ظهر لك؟ (مثال: في صفحة التقارير ضغطت «إرسال» فظهرت رسالة «حدث خطأ غير متوقع»).",
  },
  GUIDANCE: {
    label: "استفسار عام",
    icon: CircleHelp,
    roles: ALL,
    tips: [],
    placeholder: "اكتب سؤالك بوضوح، وسيرد عليك فريق وحدة التدريب.",
  },
  OTHER: {
    label: "أخرى",
    icon: MessagesSquare,
    roles: ALL,
    tips: [],
    placeholder: "اشرح ما تحتاجه بالتفصيل.",
  },
};

export const categoriesFor = (role: Role) => (Object.keys(CATEGORIES) as TicketCategory[]).filter((c) => CATEGORIES[c].roles.includes(role));
export const tipsFor = (category: TicketCategory, role: Role) => CATEGORIES[category].tips.filter((t) => !t.roles || t.roles.includes(role));

// The journey shown to the user. WAITING_USER is a pause in "in progress", not a step of its own.
export const USER_STEPS: { label: string; statuses: TicketStatus[] }[] = [
  { label: "تم الاستلام", statuses: ["NEW"] },
  { label: "قيد المعالجة", statuses: ["IN_PROGRESS", "WAITING_USER"] },
  { label: "تم الحل", statuses: ["RESOLVED", "CLOSED"] },
];

// What each status means for the user, in their words.
export const USER_STATUS_HINT: Record<TicketStatus, string> = {
  NEW: "وصلت تذكرتك إلى فريق الدعم، وسيبدأ العمل عليها قريباً.",
  IN_PROGRESS: "يعمل فريق الدعم على تذكرتك. ستصلك الردود هنا.",
  WAITING_USER: "يحتاج فريق الدعم معلومة منك ليكمل. اقرأ آخر رد واكتب جوابك بالأسفل.",
  RESOLVED: "أخبرنا الفريق أن المشكلة حُلّت. إن لم تُحل، اكتب لنا وسنراجعها مجدداً.",
  CLOSED: "أُغلقت هذه التذكرة. إن احتجت مساعدة أخرى افتح تذكرة جديدة.",
};

export const STATUS_LABELS: Record<TicketStatus, string> = {
  NEW: "جديدة",
  IN_PROGRESS: "قيد المعالجة",
  WAITING_USER: "بانتظار المستخدم",
  RESOLVED: "تم الحل",
  CLOSED: "مغلقة",
};
// The same change, worded for the user.
export const USER_STATUS_LABELS: Record<TicketStatus, string> = { ...STATUS_LABELS, NEW: "تم الاستلام", WAITING_USER: "بانتظار ردك" };

export const userBadge = (s: TicketStatus) => `TICKET_USER_${s}`;
export const staffBadge = (s: TicketStatus) => `TICKET_STAFF_${s}`;

// "منذ ٣ ساعات" style times, for lists where recency matters more than the date.
const relative = new Intl.RelativeTimeFormat("ar-u-nu-latn", { numeric: "auto" });
export const timeAgo = (iso: string) => {
  const minutes = Math.round((new Date(iso).getTime() - Date.now()) / 60000);
  if (Math.abs(minutes) < 1) return "الآن";
  if (Math.abs(minutes) < 60) return relative.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return relative.format(hours, "hour");
  const days = Math.round(hours / 24);
  if (Math.abs(days) < 30) return relative.format(days, "day");
  return new Date(iso).toLocaleDateString("ar-SA-u-ca-gregory-nu-latn", { year: "numeric", month: "short", day: "numeric" });
};

export const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("ar-SA-u-ca-gregory-nu-latn", { year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
