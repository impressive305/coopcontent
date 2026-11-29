"use client";

import { ApprovedCompanyOnly } from "@/components/dashboard/role-only";
import { CompanyTrainees } from "@/components/company/trainees";

export default function Page() {
  return (
    <ApprovedCompanyOnly>
      <CompanyTrainees />
    </ApprovedCompanyOnly>
  );
}
