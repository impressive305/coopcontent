"use client";

import { Suspense } from "react";
import { ApprovedCompanyOnly } from "@/components/dashboard/role-only";
import { CompanyApplicants } from "@/components/company/applicants";

export default function Page() {
  return (
    <ApprovedCompanyOnly>
      {/* The opportunity filter is read from the URL. */}
      <Suspense>
        <CompanyApplicants />
      </Suspense>
    </ApprovedCompanyOnly>
  );
}
