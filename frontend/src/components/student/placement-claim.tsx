"use client";

import { useState } from "react";
import { FileCheck2, Info, Upload } from "lucide-react";
import { api, type DirectoryCompany, type Placement } from "@/lib/api";
import { useData } from "@/lib/use-data";
import { Alert, Button, Drawer, Field, cx, useAction } from "../ui";

const MAX_LETTER_BYTES = 2 * 1024 * 1024;
const ACCEPT = "application/pdf,image/png,image/jpeg,image/webp";

const readAsDataUrl = (file: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("تعذّرت قراءة الملف، جرّب ملفاً آخر."));
    reader.readAsDataURL(file);
  });

// Phone photos are often larger than the limit: shrink them in the browser first.
async function shrinkImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 2200 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
  if (!blob) throw new Error("تعذّر تجهيز الصورة، جرّب ملفاً آخر.");
  return blob;
}

type Letter = { name: string; size: number; dataUrl: string };

async function prepareLetter(file: File): Promise<Letter> {
  if (!ACCEPT.split(",").includes(file.type)) throw new Error("الخطاب يجب أن يكون ملف PDF أو صورة (PNG أو JPEG أو WebP).");
  const blob = file.type.startsWith("image/") && file.size > MAX_LETTER_BYTES ? await shrinkImage(file) : file;
  if (blob.size > MAX_LETTER_BYTES) throw new Error("حجم الخطاب يجب ألا يتجاوز 2 ميجابايت. احفظ ملف PDF بحجم أصغر أو ارفع صورة له.");
  return { name: file.name, size: blob.size, dataUrl: await readAsDataUrl(blob) };
}

const kb = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} ميجابايت` : `${Math.max(1, Math.round(bytes / 1024))} كيلوبايت`);
const day = (iso: string) => iso.slice(0, 10);

// Reporting an acceptance (or correcting one the training unit sent back).
export function PlacementClaim({ existing, onDone, onClose }: { existing?: Placement; onDone: () => void; onClose: () => void }) {
  const directory = useData<DirectoryCompany[]>("/companies");
  const [company, setCompany] = useState(existing?.company.name ?? "");
  const [city, setCity] = useState(existing && !existing.company.verified ? existing.company.city : "");
  const [title, setTitle] = useState(existing?.title ?? "");
  const [startDate, setStart] = useState(existing ? day(existing.startDate) : "");
  const [endDate, setEnd] = useState(existing ? day(existing.endDate) : "");
  const [letter, setLetter] = useState<Letter | null>(null);
  const [letterError, setLetterError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const action = useAction();

  // A directory company is matched by its exact name; anything else is a new one with a city.
  const listed = directory.data?.find((c) => c.name.trim() === company.trim());
  const unlisted = company.trim().length >= 2 && directory.data && !listed;
  const needsLetter = !existing?.letter;
  const ready = company.trim().length >= 2 && (!unlisted || city.trim().length >= 2) && title.trim().length >= 2 && startDate && endDate && (letter || !needsLetter) && confirmed;

  const pick = async (file: File | undefined) => {
    setLetterError(null);
    setLetter(null);
    if (!file) return;
    try { setLetter(await prepareLetter(file)); } catch (e) { setLetterError((e as Error).message); }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = {
      ...(listed ? { companyId: listed.id } : { companyName: company.trim(), companyCity: city.trim() }),
      title: title.trim(),
      startDate,
      endDate,
      ...(letter && { letter: letter.dataUrl }),
    };
    const ok = await action.run(() =>
      existing ? api(`/placements/${existing.id}/claim`, { method: "PUT", body }) : api("/placements/claim", { method: "POST", body }),
    );
    if (ok) onDone();
  };

  return (
    <Drawer title={existing ? "تعديل بيانات تدريبك" : "سجّل قبولك في جهة تدريب"} onClose={onClose}>
      <div className="flex gap-3 rounded-xl bg-brand-soft p-4 text-sm leading-6">
        <Info className="mt-0.5 size-5 shrink-0 text-brand" />
        <p>
          يبدأ تدريبك في المنصة فور الإرسال، فتستطيع العمل على خطتك ورفع تقاريرك مباشرة.
          تتحقق وحدة التدريب من خطاب القبول بعدها، ولا تظهر بياناتك للجهة قبل التحقق.
        </p>
      </div>
      {existing?.reviewNote && (
        <Alert>سبب عدم الاعتماد: {existing.reviewNote}</Alert>
      )}

      <form onSubmit={submit} className="space-y-5">
        <div className="space-y-2">
          <Field
            label="جهة التدريب"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            list="claim-companies"
            required
            minLength={2}
            maxLength={200}
            placeholder="ابدأ بكتابة اسم الجهة"
            hint={listed ? `من دليل المنصة · ${listed.city}` : "اختر من القائمة، أو اكتب اسم الجهة كما في خطاب القبول إن لم تكن موجودة."}
          />
          <datalist id="claim-companies">{directory.data?.map((c) => <option key={c.id} value={c.name}>{c.city}</option>)}</datalist>
          {unlisted && (
            <div className="rounded-xl border border-dashed border-line p-3">
              <p className="mb-3 text-xs leading-5 text-subtle">هذه الجهة ليست في دليل المنصة بعد، وستراجع وحدة التدريب بياناتها. أضف مدينتها:</p>
              <Field label="مدينة الجهة" value={city} onChange={(e) => setCity(e.target.value)} required minLength={2} maxLength={100} placeholder="مثال: الرياض" />
            </div>
          )}
        </div>

        <Field label="المسمى التدريبي" value={title} onChange={(e) => setTitle(e.target.value)} required minLength={2} maxLength={200} placeholder="كما ورد في خطاب القبول، مثل: متدرب تحليل بيانات" />

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="تاريخ بداية التدريب" type="date" value={startDate} onChange={(e) => setStart(e.target.value)} required />
          <Field label="تاريخ نهاية التدريب" type="date" value={endDate} min={startDate || undefined} onChange={(e) => setEnd(e.target.value)} required />
        </div>

        <div>
          <span className="mb-1.5 block text-sm font-medium">خطاب القبول {needsLetter ? "" : "(اختياري)"}</span>
          <label className={cx("flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed p-5 text-center text-sm transition", letter ? "border-emerald-400 bg-emerald-50/60 dark:bg-emerald-500/10" : "border-line hover:border-brand/50")}>
            {letter ? <FileCheck2 className="size-7 text-emerald-600" /> : <Upload className="size-7 text-subtle" />}
            {letter ? (
              <span><span className="font-medium">{letter.name}</span> · {kb(letter.size)}<span className="block text-xs text-subtle">اضغط لاختيار ملف آخر</span></span>
            ) : (
              <span>
                <span className="font-medium text-brand">اختر ملف الخطاب</span>
                <span className="block text-xs text-subtle">
                  {needsLetter ? "PDF أو صورة واضحة، حتى 2 ميجابايت. يكفي البريد الرسمي من الجهة إن لم يصلك خطاب." : "الخطاب السابق محفوظ. ارفع خطاباً جديداً فقط إن طُلب منك."}
                </span>
              </span>
            )}
            <input type="file" accept={ACCEPT} className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
          </label>
          <div className="mt-2"><Alert>{letterError}</Alert></div>
        </div>

        <label className="flex items-start gap-3 rounded-xl bg-muted p-3.5 text-sm leading-6">
          <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="mt-1 size-4 accent-brand" />
          <span>أقرّ بأن هذه البيانات صحيحة، وأن الخطاب صادر من الجهة. أعلم أن البيانات غير الصحيحة تُلغي تسجيل التدريب.</span>
        </label>

        <Alert>{action.error}</Alert>
        <Button type="submit" disabled={action.busy || !ready} className="w-full py-3">
          {action.busy ? "جارٍ الإرسال..." : existing ? "إعادة الإرسال للتحقق" : "تسجيل تدريبي"}
        </Button>
        <p className="text-center text-xs text-subtle">
          خطاب القبول لا يطّلع عليه إلا أنت ووحدة التدريب.
        </p>
      </form>
    </Drawer>
  );
}
