"use client";

import { api, type CompanyProfile } from "@/lib/api";
import { useData } from "@/lib/use-data";
import { AccreditedBadge, LogoUploader } from "../company-logo";
import { CompanyProfileForm } from "../company-profile-form";
import { Alert, Card } from "../ui";

export function CompanyProfilePage() {
  const { data, error, reload } = useData<CompanyProfile>("/companies/me");
  return (
    <Card title="ملف الجهة كما يراه الطلاب" description="يتواصل الطلاب معكم عبر بريد التقديم وموقعكم الإلكتروني، لذا احرصوا على اكتمال هذه البيانات.">
      <Alert>{error}</Alert>
      {data && (
        <div className="space-y-6">
          <LogoUploader endpoint="/companies/me/logo" companyId={data.id} name={data.name} version={data.logoVersion} onChange={reload} />
          {data.accredited && <p className="flex items-center gap-2 text-sm text-subtle"><AccreditedBadge />يرى الطلاب هذه العلامة بجانب اسم جهتكم.</p>}
          <CompanyProfileForm initial={data} submitLabel="حفظ الملف" onSubmit={(body) => api("/companies/me", { method: "PATCH", body }).then(reload)} />
        </div>
      )}
    </Card>
  );
}
