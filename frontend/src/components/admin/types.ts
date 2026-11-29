import type { ApplicationStatus, CompanyProfile, CompanyReview, Degree, Placement, Role, TrainingPlan } from "@/lib/api";

// Shapes returned by the /admin endpoints (only the fields the UI uses).
export type AdminUser = {
  id: number;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
  student: { id: number; universityId: string; university: string; major: string; degree: Degree | null } | null;
  company: { id: number; name: string; verified: boolean } | null;
};

export type AdminPlacement = {
  id: number;
  title: string | null;
  startDate: string;
  endDate: string;
  status: "ACTIVE" | "COMPLETED";
  source: Placement["source"];
  verification: Placement["verification"];
  reviewNote: string | null;
  createdAt: string;
  letter: Placement["letter"];
  // `verified` is false for a company a student added that the unit has not reviewed yet.
  company: { id: number; name: string; city?: string; verified?: boolean };
  supervisor: { id: number; name: string } | null;
  student: { id: number; user: { id: number; name: string } };
  application: { opportunity: { title: string } } | null;
  _count: { reports: number };
};

export type AdminOpportunity = {
  id: number;
  title: string;
  description: string;
  major: string;
  city: string;
  seats: number;
  durationWeeks: number;
  deadline: string;
  isOpen: boolean;
  createdAt: string;
  company: { id: number; name: string };
  _count: { applications: number };
};

export type AdminUserDetails = Omit<AdminUser, "student" | "company"> & {
  student: (NonNullable<AdminUser["student"]> & {
    gpa: string | null;
    gpaScale: number | null;
    skills: string[];
    applications: { id: number; status: ApplicationStatus; createdAt: string; opportunity: { title: string; company: { name: string } } }[];
    placements: AdminPlacement[];
    plans: (Pick<TrainingPlan, "id" | "source" | "durationWeeks" | "isActive" | "createdAt"> & { title: string; progress: { done: number; total: number } })[];
  }) | null;
  company: (CompanyProfile & { opportunities: AdminOpportunity[]; placements: AdminPlacement[] }) | null;
  supervisedUnits: AdminPlacement[];
};

export type AdminCompany = CompanyProfile & {
  crNumber: string | null;
  reviewStatus: CompanyReview;
  reviewedAt: string | null;
  createdAt: string;
  user: { id: number; name: string; email: string } | null;
  _count: { opportunities: number; placements: number };
};

export type CompanyNote = { id: number; body: string; createdAt: string; author: { id: number; name: string } | null };

export type AdminCompanyDetails = AdminCompany & {
  user: { id: number; name: string; email: string; createdAt: string } | null;
  notes: CompanyNote[];
};

// Status badges for a company's sign-up request.
export const REVIEW_BADGES: Record<CompanyReview, string> = {
  PENDING: "REVIEW_PENDING",
  CONTACTED: "REVIEW_CONTACTED",
  APPROVED: "REVIEW_APPROVED",
  REJECTED: "REVIEW_REJECTED",
};

export const ROLE_LABELS: Record<Role, string> = { STUDENT: "طالب", COMPANY: "جهة تدريب", SUPERVISOR: "مشرف أكاديمي", ADMIN: "مسؤول" };

// Confirmation for destructive actions that cannot be undone.
export const confirmDelete = (what: string) => window.confirm(`حذف ${what} نهائياً؟ لا يمكن التراجع عن ذلك.`);
