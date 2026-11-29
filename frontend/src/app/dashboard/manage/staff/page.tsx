"use client";

import { AdminOnly } from "@/components/dashboard/role-only";
import { AdminStaff } from "@/components/admin/staff";

export default function Page() {
  return (
    <AdminOnly>
      <AdminStaff />
    </AdminOnly>
  );
}
