"use client";

import { ApprovedCompanyOnly } from "@/components/dashboard/role-only";
import { CompanyOpportunities } from "@/components/company/opportunities";

export default function Page() {
  return (
    <ApprovedCompanyOnly>
      <CompanyOpportunities />
    </ApprovedCompanyOnly>
  );
}
