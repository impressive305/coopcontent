"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { can, type AdminPermission, type Role } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

// Role-specific sections redirect other roles back to their dashboard.
// This only shapes the UI: the API enforces every role itself.
export function RoleOnly({ role, children }: { role: Role | Role[]; children: React.ReactNode }) {
  const { user } = useAuth();
  const router = useRouter();
  const allowed = !!user && ([] as Role[]).concat(role).includes(user.role);
  useEffect(() => {
    if (user && !allowed) router.replace("/dashboard");
  }, [user, allowed, router]);
  return allowed ? <>{children}</> : null;
}

export const StudentOnly = ({ children }: { children: React.ReactNode }) => <RoleOnly role="STUDENT">{children}</RoleOnly>;
// Company pages that need an approved sign-up request; others go back to the request status.
export function ApprovedCompanyOnly({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const router = useRouter();
  const allowed = user?.role === "COMPANY" && !!user.company?.verified;
  useEffect(() => {
    if (user && !allowed) router.replace("/dashboard");
  }, [user, allowed, router]);
  return allowed ? <>{children}</> : null;
}
// Staff pages: the permission defaults to SYSTEM. The API checks the same permission on every request.
export function AdminOnly({ permission = "SYSTEM", children }: { permission?: AdminPermission; children: React.ReactNode }) {
  const { user } = useAuth();
  const router = useRouter();
  const allowed = can(user, permission);
  useEffect(() => {
    if (user && !allowed) router.replace("/dashboard");
  }, [user, allowed, router]);
  return allowed ? <>{children}</> : null;
}
// Everyone who can open support tickets (admins answer them instead).
export const TicketAuthorOnly = ({ children }: { children: React.ReactNode }) => <RoleOnly role={["STUDENT", "COMPANY", "SUPERVISOR"]}>{children}</RoleOnly>;
