"use client";

import { ApprovedCompanyOnly } from "@/components/dashboard/role-only";
import { CompanyProfilePage } from "@/components/company/profile";

export default function Page() {
  return (
    <ApprovedCompanyOnly>
      <CompanyProfilePage />
    </ApprovedCompanyOnly>
  );
}
