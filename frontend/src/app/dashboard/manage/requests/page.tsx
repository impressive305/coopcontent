"use client";

import { AdminOnly } from "@/components/dashboard/role-only";
import { AdminRequests } from "@/components/admin/requests";

export default function Page() {
  return (
    <AdminOnly permission="COMPANIES">
      <AdminRequests />
    </AdminOnly>
  );
}
