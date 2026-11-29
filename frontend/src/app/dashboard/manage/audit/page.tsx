"use client";

import { AdminOnly } from "@/components/dashboard/role-only";
import { AdminAudit } from "@/components/admin/audit";

export default function Page() {
  return (
    <AdminOnly>
      <AdminAudit />
    </AdminOnly>
  );
}
