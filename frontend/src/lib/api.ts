export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

export type Role = "STUDENT" | "SUPERVISOR" | "COMPANY" | "ADMIN";

export type Degree = "DIPLOMA" | "BACHELOR";
export const DEGREES: Record<Degree, string> = { DIPLOMA: "دبلوم", BACHELOR: "بكالوريوس" };

export class ApiError extends Error {
  constructor(public status: number, message: string, public details?: unknown) {
    super(message);
  }
}

// Sessions live in an httpOnly cookie set by the API; this code never sees the token.
// Earlier versions kept it in localStorage: remove any copy left in this browser.
export const clearLegacyToken = () => {
  try {
    localStorage.removeItem("coopconnect.token");
  } catch {
    // Storage unavailable: nothing to clear.
  }
};

// Arabic wording for the API's common errors; anything else is shown as sent.
const ERROR_MESSAGES: Record<string, string> = {
  "Invalid email or password": "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
  "This account is suspended": "هذا الحساب موقوف. تواصل مع وحدة التدريب.",
  "The supervisor role is currently disabled": "دور المشرف الأكاديمي معطّل حالياً.",
  "Duplicate value": "هذه البيانات مسجّلة مسبقاً، مثل البريد الإلكتروني أو الرقم الجامعي.",
  "Validation failed": "تحقّق من البيانات المدخلة.",
  "Authentication required": "سجّل الدخول للمتابعة.",
  "Invalid or expired token": "انتهت الجلسة، سجّل الدخول مجدداً.",
  "Forbidden": "ليست لديك صلاحية لهذا الإجراء.",
  "Internal server error": "حدث خطأ في الخادم، حاول لاحقاً.",
  "Logo must be a PNG, JPEG or WebP image": "الشعار يجب أن يكون صورة PNG أو JPEG أو WebP.",
  "Logo must be 300 KB or smaller": "حجم الشعار يجب ألا يتجاوز 300 كيلوبايت.",
  "Request origin not allowed": "رُفض الطلب لأنه لم يصدر من المنصة.",
  "Password must be at least 10 characters": "كلمة المرور يجب ألا تقل عن 10 أحرف.",
  "Password is too long": "كلمة المرور طويلة جداً.",
  "Password must include letters and numbers": "كلمة المرور يجب أن تجمع أحرفاً وأرقاماً.",
  "Password is too common": "كلمة المرور شائعة وسهلة التخمين، اختر غيرها.",
  "Password must not contain your name or email": "كلمة المرور يجب ألا تحتوي على اسمك أو بريدك.",
  "Too many open tickets": "لديك عدة تذاكر قيد المعالجة. أضف سؤالك في إحداها، أو انتظر حتى يحلّها فريق الدعم.",
  "Ticket is closed": "هذه التذكرة مغلقة.",
  "Nothing to update": "لا يوجد ما يُحدَّث.",
  "Ticket not found": "التذكرة غير موجودة.",
  "Ticket has reached its message limit": "وصلت التذكرة إلى الحد الأقصى من الرسائل. افتح تذكرة جديدة.",
  "Too many requests": "طلبات كثيرة خلال وقت قصير، حاول بعد قليل.",
  "Student already has an active placement": "لديك تدريب قائم بالفعل في المنصة.",
  "Choose a listed company, or enter the name and city of one that is not listed": "اختر الجهة من القائمة، أو اكتب اسم الجهة ومدينتها إن لم تكن موجودة.",
  "Company not found": "الجهة غير موجودة في الدليل. اكتب اسمها ومدينتها لنضيفها.",
  "End date must be after the start date": "تاريخ الانتهاء يجب أن يكون بعد تاريخ البدء.",
  "Training cannot be longer than a year": "مدة التدريب لا يمكن أن تتجاوز سنة.",
  "Start date must be within a year of today": "تاريخ البدء يجب أن يكون خلال سنة من اليوم.",
  "Letter must be a PDF or an image": "الخطاب يجب أن يكون ملف PDF أو صورة (PNG أو JPEG أو WebP).",
  "Letter must be 2 MB or smaller": "حجم الخطاب يجب ألا يتجاوز 2 ميجابايت.",
  "Letter must be base64 encoded": "تعذّر قراءة ملف الخطاب، جرّب ملفاً آخر.",
  "Request body is too large": "حجم الملف المرفوع كبير جداً.",
  "Malformed request body": "تعذّر قراءة البيانات المرسلة.",
  "Placement is already verified": "تحققت وحدة التدريب من تدريبك، ولا يمكن تعديله الآن. تواصل معها عبر الدعم الفني.",
  "Placement was not verified": "لم تعتمد وحدة التدريب تدريبك. عدّل بياناته وأعد إرساله أولاً.",
  "Placement is not active": "هذا التدريب غير نشط.",
  "A reason is required to reject": "اكتب سبب الرفض ليطّلع عليه الطالب.",
  "Opportunity has applications; close it instead": "لا يمكن حذف فرصة تقدّم عليها طلاب، أغلقها بدلاً من ذلك ليبقى سجل طلباتهم.",
  "All seats are filled": "اكتملت مقاعد هذه الفرصة. زد عدد المقاعد من صفحة الفرص لقبول المزيد.",
  "Application has already been decided": "سبق اتخاذ قرار في هذا الطلب.",
  "Company must be verified by an admin first": "يمكنكم نشر الفرص بعد قبول طلب تسجيل الجهة.",
  "Opportunity is closed": "انتهى التقديم على هذه الفرصة.",
  "Password change required": "غيّر كلمة المرور المؤقتة أولاً للمتابعة.",
  "Current password is incorrect": "كلمة المرور الحالية غير صحيحة.",
  "New password must differ from the current one": "اختر كلمة مرور مختلفة عن الحالية.",
  "You cannot change your own access": "لا يمكنك تعديل صلاحياتك أو حسابك بنفسك. يتولى ذلك مسؤول نظام آخر.",
  "At least one active system administrator must remain": "يجب أن يبقى مسؤول نظام واحد نشط على الأقل.",
  "You cannot suspend your own account": "لا يمكنك إيقاف حسابك بنفسك.",
  "You cannot delete your own account": "لا يمكنك حذف حسابك بنفسك.",
};

// The server says how many seconds remain; round up to whole minutes for the user.
function tooManyRequests(retryAfter: unknown): string {
  if (typeof retryAfter !== "number" || !Number.isFinite(retryAfter) || retryAfter <= 0) return ERROR_MESSAGES["Too many requests"];
  const minutes = Math.ceil(retryAfter / 60);
  const wait = minutes === 1 ? "دقيقة" : minutes === 2 ? "دقيقتين" : minutes <= 10 ? `${minutes} دقائق` : `${minutes} دقيقة`;
  return `محاولات كثيرة خلال وقت قصير. حاول مرة أخرى بعد ${wait}.`;
}

export async function api<T = unknown>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: options.method ?? "GET",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError(0, "تعذّر الاتصال بالخادم. تأكد من اتصالك أو حاول بعد قليل.");
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    const details = data?.details;
    // A validation error says which rule failed; show that rule rather than a generic message.
    const detail = Array.isArray(details) ? details.map((d) => ERROR_MESSAGES[d?.message]).find(Boolean) : undefined;
    const translated = detail ?? (res.status === 429 ? tooManyRequests(data?.retryAfter) : ERROR_MESSAGES[data?.error]);
    const first = !translated && Array.isArray(details) && details[0]?.message ? `: ${details[0].message}` : "";
    throw new ApiError(res.status, translated ?? `${data?.error ?? "تعذّر تنفيذ الطلب"}${first}`, details);
  }
  return data as T;
}

// Shapes returned by the API (only the fields the UI uses).
export type User = {
  id: number;
  name: string;
  email: string;
  role: Role;
  isActive?: boolean;
  createdAt?: string;
  student?: { major: string; university: string; universityId: string; degree: Degree | null; gpa: string | null; gpaScale: number | null; skills: string[] } | null;
  company?: { id: number; name: string; verified: boolean; reviewStatus?: CompanyReview } | null;
  // Staff (role ADMIN) only.
  adminPermissions?: AdminPermission[];
  // A temporary password is in place: nothing works until it is replaced.
  mustChangePassword?: boolean;
};

export type AdminPermission = "SYSTEM" | "SUPPORT" | "COMPANIES";
export const ADMIN_PERMISSIONS: Record<AdminPermission, { label: string; text: string }> = {
  SYSTEM: { label: "مسؤول نظام", text: "كل الصلاحيات: الحسابات والموظفون، والفرص والتدريب، والجهات، والدعم الفني، وسجل العمليات." },
  SUPPORT: { label: "دعم فني", text: "تذاكر الدعم فقط: الرد على المستخدمين وتغيير حالات التذاكر." },
  COMPANIES: { label: "قبول الجهات", text: "طلبات تسجيل الجهات ودليل الجهات: المراجعة والتواصل والقبول والشعارات." },
};

// Whether a staff member may manage an area; system administrators may manage all.
export const can = (user: Pick<User, "role" | "adminPermissions"> | null | undefined, permission: AdminPermission) =>
  user?.role === "ADMIN" && !!user.adminPermissions && (user.adminPermissions.includes("SYSTEM") || user.adminPermissions.includes(permission));

export type WorkMode = "ONSITE" | "REMOTE" | "HYBRID";
export const WORK_MODES: Record<WorkMode, string> = { ONSITE: "حضوري", REMOTE: "عن بُعد", HYBRID: "مرن (حضوري وعن بُعد)" };

export type Opportunity = {
  id: number;
  title: string;
  description: string;
  requirements: string | null;
  major: string;
  city: string;
  workMode: WorkMode;
  // Whether the company pays a training allowance.
  paid: boolean;
  seats: number;
  durationWeeks: number;
  deadline: string;
  isOpen: boolean;
  createdAt?: string;
  company?: { name: string; city: string; sector: string };
  _count?: { applications: number };
  // On the company's own list: applicants per status.
  applicants?: Partial<Record<ApplicationStatus, number>>;
};

// Open for applications: not closed by the company and before the deadline.
export const isAcceptingApplications = (o: Pick<Opportunity, "isOpen" | "deadline">) => o.isOpen && new Date(o.deadline) >= new Date();

// An applicant as a company sees them.
export type CompanyApplication = {
  id: number;
  status: ApplicationStatus;
  coverLetter: string | null;
  createdAt: string;
  decidedAt: string | null;
  opportunity: { id: number; title: string; seats: number; isOpen: boolean };
  student: { id: number; major: string; university: string; degree: Degree | null; gpa: string | null; gpaScale: number | null; skills: string[]; user: { name: string; email: string } };
};

export type CompanyStats = {
  opportunities: number;
  openOpportunities: number;
  applications: Partial<Record<ApplicationStatus, number>>;
  trainees: number;
  completed: number;
};

export type CompanyReview = "PENDING" | "CONTACTED" | "APPROVED" | "REJECTED";

export type CompanyProfile = {
  id: number;
  name: string;
  city: string;
  sector: string;
  verified: boolean;
  // The accreditation badge, granted by the training unit.
  accredited: boolean;
  description: string | null;
  website: string | null;
  contactEmail: string | null;
  phone: string | null;
  address: string | null;
  majors: string[];
  coopOpen: boolean;
  // Where the company's sign-up request stands with the training unit.
  reviewStatus?: CompanyReview;
  // Changes when the logo does; null when the company has none.
  logoVersion?: number | null;
};

export const logoUrl = (companyId: number, version: number) => `${API_URL}/logos/${companyId}?v=${version}`;

// A company as students see it in the directory; `email` is where they apply.
export type DirectoryCompany = Omit<CompanyProfile, "verified"> & {
  email: string | null;
  _count?: { opportunities: number };
  opportunities?: Opportunity[];
};

export type ApplicationStatus = "PENDING" | "ACCEPTED" | "REJECTED" | "WITHDRAWN";

export type Application = {
  id: number;
  status: ApplicationStatus;
  coverLetter?: string | null;
  createdAt: string;
  opportunity?: Opportunity;
  student?: { major: string; university: string; degree?: Degree | null; gpa?: string | null; gpaScale?: number | null; skills: string[]; user: { name: string; email: string } };
};

export type Placement = {
  id: number;
  startDate: string;
  endDate: string;
  status: "ACTIVE" | "COMPLETED";
  // PLATFORM: accepted on the platform. ADMIN: recorded by the training unit. STUDENT: reported by the student.
  source: "PLATFORM" | "ADMIN" | "STUDENT";
  verification: PlacementVerification;
  verifiedAt: string | null;
  // Why the training unit turned down a student's report.
  reviewNote: string | null;
  createdAt: string;
  letter: { mimeType: string; size: number; uploadedAt: string } | null;
  student: { major: string; university: string; user: { name: string; email: string } };
  company: { id: number; name: string; city: string; verified: boolean };
  supervisor: { id: number; name: string } | null;
  // Null when the admin recorded a placement the student arranged directly.
  application: { opportunity: { title: string } } | null;
  title: string | null;
  _count: { reports: number };
};

export type PlacementVerification = "PENDING" | "VERIFIED" | "REJECTED";

// Running and not turned down: the student can work and write reports.
export const isLivePlacement = (p: Pick<Placement, "status" | "verification">) => p.status === "ACTIVE" && p.verification !== "REJECTED";
// The student's current placement: a live one first, then the latest.
export const currentPlacement = <T extends Pick<Placement, "status" | "verification">>(list: T[] | null | undefined) =>
  list?.find(isLivePlacement) ?? list?.find((p) => p.status === "ACTIVE") ?? list?.[0];
// Opened in a new tab; the session cookie authorises it (student or admin only).
export const letterUrl = (placementId: number) => `${API_URL}/placements/${placementId}/letter`;

export const placementTitle = (p: Pick<Placement, "title" | "application">) =>
  p.title ?? p.application?.opportunity.title ?? "تدريب تعاوني";

export type Report = {
  id: number;
  type: "WEEKLY" | "FINAL";
  weekNo: number | null;
  tasks: string;
  hours: number;
  skills: string;
  challenges?: string | null;
  status: "SUBMITTED" | "APPROVED" | "RETURNED";
  feedback?: string | null;
  submittedAt: string;
};

export type TaskKind = "field" | "learning";
// Plans created before task kinds existed have no kind; treat those tasks as field work.
export type PlanTask = { id: string; title: string; done: boolean; kind?: TaskKind };
export type PlanWeek = {
  weekNo: number;
  phase: string;
  theme: string;
  objectives: string[];
  tasks: PlanTask[];
  deliverable: string;
  skills: string[];
  // What the student says they learned, written once the week is over.
  learned?: string;
};
export type PlanContent = {
  title: string;
  summary: string;
  goals: string[];
  skills: { name: string; category: "technical" | "professional" }[];
  phases: { key: string; name: string; startWeek: number; endWeek: number }[];
  weeks: PlanWeek[];
  milestones: { weekNo: number; title: string }[];
  evaluation: { criterion: string; weight: number }[];
};
export type TrainingPlan = {
  id: number;
  major: string | null;
  focus: string | null;
  sector: string | null;
  majorKey: string | null;
  trackKey: string | null;
  durationWeeks: number;
  hoursPerWeek: number;
  startDate: string | null;
  source: "ENGINE" | "AI" | "MANUAL";
  // The language the plan is written in; the interface stays Arabic either way.
  language: PlanLanguage;
  model: string | null;
  content: PlanContent;
  isActive: boolean;
  createdAt: string;
  notice?: string | null;
};
export type PlanLanguage = "ar" | "en";
export const PLAN_LANGUAGES: Record<PlanLanguage, string> = { ar: "العربية", en: "English" };
export type PlanSummary = Pick<TrainingPlan, "id" | "major" | "focus" | "durationWeeks" | "source" | "language" | "isActive" | "createdAt">;
export type PlanCatalog = {
  aiAvailable: boolean;
  major: string;
  majorGroups: { name: string; majors: string[] }[];
  sectors: string[];
  fields: string[];
  placement: { company: string; sector: string; opportunity: string | null; startDate: string; durationWeeks: number } | null;
};

// Plan progress helpers shared by the overview and plan pages.
export const planProgress = (plan: PlanContent) => {
  const tasks = plan.weeks.flatMap((w) => w.tasks);
  const done = tasks.filter((t) => t.done).length;
  return { done, total: tasks.length, percent: tasks.length ? Math.round((done / tasks.length) * 100) : 0 };
};

// The calendar week if the plan has a start date, else the first week with open
// tasks (the last week once everything is done, the first while nothing is planned).
export const currentWeekNo = (plan: TrainingPlan) => {
  const weeks = plan.content.weeks;
  if (plan.startDate) {
    const elapsed = Math.floor((Date.now() - Date.parse(plan.startDate)) / (7 * 864e5)) + 1;
    return Math.min(Math.max(elapsed, 1), weeks.length);
  }
  const open = weeks.find((w) => w.tasks.some((t) => !t.done));
  if (open) return open.weekNo;
  return weeks.some((w) => w.tasks.length) ? weeks.length : 1;
};

// A week is over once all its tasks are done, or (with a start date) once the calendar has moved past it.
export const weekIsOver = (week: Pick<PlanWeek, "weekNo" | "tasks">, startDate: string | null, current: number) =>
  (week.tasks.length > 0 && week.tasks.every((t) => t.done)) || (!!startDate && week.weekNo < current);

// Finished weeks the student has not yet written up, most recent first.
export const weeksAwaitingReflection = (plan: TrainingPlan) => {
  const current = currentWeekNo(plan);
  return plan.content.weeks.filter((w) => !w.learned?.trim() && weekIsOver(w, plan.startDate, current)).reverse();
};

export const REFLECTION_MIN = 10;
export const REFLECTION_MAX = 2000;

export const TASK_KINDS: Record<TaskKind, string> = { field: "تدريب ميداني", learning: "تعلّم ذاتي" };

export const tasksByKind = (plan: PlanContent) => {
  const counts: Record<TaskKind, number> = { field: 0, learning: 0 };
  for (const t of plan.weeks.flatMap((w) => w.tasks)) counts[t.kind ?? "field"] += 1;
  return counts;
};

export type TicketCategory = "ACCOUNT" | "PLAN" | "OPPORTUNITIES" | "REPORTS" | "TECHNICAL" | "GUIDANCE" | "OTHER";
export type TicketStatus = "NEW" | "IN_PROGRESS" | "WAITING_USER" | "RESOLVED" | "CLOSED";
export type TicketPriority = "NORMAL" | "HIGH";
// MESSAGE: the conversation. STATUS: the team changed the status. NOTE: internal, admins only.
export type TicketEntry = {
  id: number;
  kind: "MESSAGE" | "STATUS" | "NOTE";
  status: TicketStatus | null;
  body: string;
  fromStaff: boolean;
  createdAt: string;
  author?: { id: number; name: string } | null;
};
export type TicketSummary = {
  id: number;
  subject: string;
  category: TicketCategory;
  status: TicketStatus;
  unreadByUser: boolean;
  lastActivityAt: string;
  createdAt: string;
  closedAt: string | null;
  _count: { messages: number };
  lastMessage: { body: string; fromStaff: boolean; createdAt: string } | null;
  // Present in the admins' views only.
  priority?: TicketPriority;
  awaitingStaff?: boolean;
  author?: { id: number; name: string; email: string; role: Role };
};
export type Ticket = Omit<TicketSummary, "_count" | "lastMessage"> & { messages: TicketEntry[] };

// Weeks of a placement that have already started, capped at its length.
export const placementWeeksElapsed = (p: Pick<Placement, "startDate" | "endDate">) => {
  const week = 7 * 864e5;
  const total = Math.round((Date.parse(p.endDate) - Date.parse(p.startDate)) / week);
  return Math.max(0, Math.min(Math.ceil((Date.now() - Date.parse(p.startDate)) / week), total));
};
