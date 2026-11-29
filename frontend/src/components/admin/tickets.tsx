"use client";

import { useState } from "react";
import { BellRing, Eye, EyeOff, Flag, Lock, Mail, RotateCcw, Search, Send } from "lucide-react";
import { api, type Ticket, type TicketStatus, type TicketSummary } from "@/lib/api";
import { useData } from "@/lib/use-data";
import { CATEGORIES, STATUS_LABELS, staffBadge, timeAgo } from "../support/meta";
import { TicketThread } from "../support/thread";
import { notifyTicketsChanged } from "../support/tickets";
import { Alert, Button, Card, Drawer, Empty, StatusBadge, cx, formatDate, inputClass, useAction } from "../ui";
import { ROLE_LABELS } from "./types";
import { useConfirm } from "../confirm-dialog";

const STATUSES = Object.keys(STATUS_LABELS) as TicketStatus[];
type View = "awaiting" | TicketStatus | "all";
const VIEWS: { key: View; label: string }[] = [
  { key: "awaiting", label: "تحتاج إجراء" },
  ...STATUSES.map((s) => ({ key: s as View, label: STATUS_LABELS[s] })),
  { key: "all", label: "الكل" },
];

// Common answers, each with the status it usually leaves the ticket in. The admin edits before sending.
const TEMPLATES: { label: string; status: TicketStatus; body: string }[] = [
  { label: "استلمنا الطلب ونعمل عليه", status: "IN_PROGRESS", body: "شكراً لتواصلك. استلمنا طلبك ونعمل عليه الآن، وسنوافيك بالتحديث هنا." },
  { label: "طلب تفاصيل إضافية", status: "WAITING_USER", body: "شكراً لتواصلك. حتى نساعدك بدقة نحتاج منك:\n- الصفحة التي ظهرت فيها المشكلة.\n- الخطوات التي قمت بها.\n- نص رسالة الخطأ كما ظهرت لك، إن وُجدت." },
  { label: "تجربة تحديث الصفحة", status: "WAITING_USER", body: "جرّب تحديث الصفحة، أو تسجيل الخروج ثم الدخول مرة أخرى، وأخبرنا بالنتيجة هنا." },
  { label: "تم حل المشكلة", status: "RESOLVED", body: "تم حل المشكلة. نرجو التأكد من ذلك من جهتك، وإن استمرت فاكتب لنا هنا وسنراجعها مباشرة." },
];

type Counts = { awaiting: number; statuses: Partial<Record<TicketStatus, number>> };

// ---------- One ticket ----------

function Composer({ ticket, onDone }: { ticket: Ticket; onDone: () => void }) {
  const closed = ticket.status === "CLOSED";
  const [mode, setMode] = useState<"reply" | "note">(closed ? "note" : "reply");
  const [body, setBody] = useState("");
  // A first answer usually means the team has started; the admin can change it before sending.
  const [next, setNext] = useState<TicketStatus | "">(ticket.status === "NEW" ? "IN_PROGRESS" : "");
  const action = useAction();
  const note = mode === "note" || closed;

  const send = () =>
    action.run(() =>
      note
        ? api(`/admin/tickets/${ticket.id}/notes`, { method: "POST", body: { body: body.trim() } })
        : api(`/admin/tickets/${ticket.id}/messages`, { method: "POST", body: { body: body.trim(), status: next || undefined } }),
    ).then((ok) => { if (ok) { setBody(""); setNext(""); onDone(); } });

  return (
    <div className={cx("space-y-3 rounded-2xl border p-4", note ? "border-dashed border-amber-400/70 bg-amber-50/50 dark:bg-amber-500/5" : "border-line")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="tablist" className="flex gap-1 rounded-xl bg-muted p-1 text-sm">
          <button role="tab" aria-selected={!note} disabled={closed} onClick={() => setMode("reply")} className={cx("rounded-lg px-3 py-1.5 disabled:opacity-50", !note && "bg-surface font-semibold shadow-sm")}>رد على المستخدم</button>
          <button role="tab" aria-selected={note} onClick={() => setMode("note")} className={cx("flex items-center gap-1.5 rounded-lg px-3 py-1.5", note && "bg-surface font-semibold shadow-sm")}><Lock className="size-3.5" />ملاحظة داخلية</button>
        </div>
        {!note && (
          <select
            aria-label="رد جاهز"
            value=""
            onChange={(e) => {
              const t = TEMPLATES[Number(e.target.value)];
              if (t) { setBody(t.body); setNext(t.status === ticket.status ? "" : t.status); }
            }}
            className="rounded-lg border border-line bg-surface px-2 py-1.5 text-sm"
          >
            <option value="">ردود جاهزة…</option>
            {TEMPLATES.map((t, i) => <option key={t.label} value={i}>{t.label}</option>)}
          </select>
        )}
      </div>

      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={5}
        maxLength={5000}
        className={inputClass}
        placeholder={note ? "للفريق فقط: ما الذي تحققت منه، وما الخطوة التالية. لا يراها المستخدم." : "اكتب الحل أو الخطوات بوضوح، وبلغة يفهمها الطالب."}
      />

      <div className="flex flex-wrap items-end justify-between gap-3">
        {!note ? (
          <label className="text-sm">
            <span className="mb-1 block text-xs text-subtle">الحالة بعد الإرسال</span>
            <select value={next} onChange={(e) => setNext(e.target.value as TicketStatus | "")} className="rounded-lg border border-line bg-surface px-2 py-1.5">
              <option value="">تبقى «{STATUS_LABELS[ticket.status]}»</option>
              {STATUSES.filter((s) => s !== ticket.status).map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
            </select>
          </label>
        ) : <span className="text-xs text-subtle">لا تغيّر الملاحظة الحالة، ولا تصل للمستخدم.</span>}
        <Button disabled={action.busy || body.trim().length < 2} onClick={send}>
          {note ? <><Lock className="size-4" />حفظ الملاحظة</> : <><Send className="size-4" />إرسال الرد</>}
        </Button>
      </div>
      <Alert>{action.error}</Alert>
    </div>
  );
}

function AdminTicketView({ id, onChanged, onClose }: { id: number; onChanged: () => void; onClose: () => void }) {
  const { data: ticket, error, reload } = useData<Ticket>(`/admin/tickets/${id}`);
  const action = useAction();
  const changed = () => { reload(); onChanged(); };
  const update = (body: { status?: TicketStatus; priority?: "NORMAL" | "HIGH" }) =>
    action.run(() => api(`/admin/tickets/${id}`, { method: "PATCH", body })).then((ok) => ok && changed());
  const confirm = useConfirm();
  const setStatus = async (status: TicketStatus) => {
    if (status === "CLOSED" && !(await confirm({ title: "إغلاق التذكرة؟", message: "لن يستطيع المستخدم الرد عليها بعد الإغلاق، ويمكنك إعادة فتحها لاحقاً.", confirmLabel: "إغلاق التذكرة" }))) return;
    update({ status });
  };

  const lastStaffReply = ticket?.messages.findLast((m) => m.kind !== "NOTE" && m.fromStaff);

  return (
    <Drawer title={ticket?.subject ?? "التذكرة"} onClose={onClose}>
      <Alert>{error || action.error}</Alert>
      {!ticket && !error && <p className="text-sm text-subtle">جارٍ التحميل...</p>}
      {ticket && (
        <>
          <div className="space-y-3">
            <p className="flex flex-wrap items-center gap-2 text-xs text-subtle">
              <StatusBadge status={staffBadge(ticket.status)} />
              {ticket.priority === "HIGH" && <span className="flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 font-medium text-red-800 dark:bg-red-500/20 dark:text-red-200"><Flag className="size-3" />عاجلة</span>}
              <span className="rounded-full bg-muted px-2.5 py-0.5">{CATEGORIES[ticket.category].label}</span>
              <span>#{ticket.id} · فُتحت في {formatDate(ticket.createdAt)}</span>
            </p>

            {ticket.author && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted p-4 text-sm">
                <div className="min-w-0">
                  <p className="font-semibold">{ticket.author.name} <span className="font-normal text-subtle">· {ROLE_LABELS[ticket.author.role]}</span></p>
                  <p className="truncate text-subtle" dir="ltr">{ticket.author.email}</p>
                </div>
                <a href={`mailto:${ticket.author.email}?subject=${encodeURIComponent(`تذكرة الدعم #${ticket.id}: ${ticket.subject}`)}`} className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium hover:border-brand">
                  <Mail className="size-3.5" />بريد
                </a>
              </div>
            )}

            {ticket.awaitingStaff && ticket.status !== "CLOSED" && (
              <p className="flex items-center gap-2 rounded-xl bg-amber-100 p-3 text-sm text-amber-900 dark:bg-amber-500/15 dark:text-amber-100">
                <BellRing className="size-4 shrink-0" />المستخدم ينتظر إجراءً: ردّ عليه أو غيّر الحالة.
              </p>
            )}
          </div>

          <section className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-subtle">الحالة</h3>
              <Button variant="ghost" disabled={action.busy} onClick={() => update({ priority: ticket.priority === "HIGH" ? "NORMAL" : "HIGH" })}>
                <Flag className={cx("size-4", ticket.priority === "HIGH" && "fill-red-500 text-red-500")} />{ticket.priority === "HIGH" ? "إلغاء الأولوية العاجلة" : "تمييز كعاجلة"}
              </Button>
            </div>
            <div role="radiogroup" aria-label="حالة التذكرة" className="flex flex-wrap gap-1.5">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  role="radio"
                  aria-checked={ticket.status === s}
                  disabled={action.busy || ticket.status === s}
                  onClick={() => setStatus(s)}
                  className={cx(
                    "rounded-lg border px-3 py-1.5 text-sm transition",
                    ticket.status === s ? "border-brand bg-brand text-white" : "border-line bg-surface hover:border-brand/50",
                  )}
                >
                  {STATUS_LABELS[s]}
                </button>
              ))}
            </div>
            <p className="text-xs text-subtle">تغيير الحالة يظهر للمستخدم في سجل التذكرة كتحديث جديد.</p>
          </section>

          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-subtle">السجل</h3>
              {lastStaffReply && (
                <span className="flex items-center gap-1.5 text-xs text-subtle">
                  {ticket.unreadByUser ? <><EyeOff className="size-3.5" />لم يطّلع المستخدم على آخر تحديث</> : <><Eye className="size-3.5" />اطّلع المستخدم على آخر تحديث</>}
                </span>
              )}
            </div>
            <TicketThread ticket={ticket} staffView />
          </section>

          {ticket.status === "CLOSED" && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted p-4 text-sm">
              <span className="text-subtle">التذكرة مغلقة. أعد فتحها لتكتب للمستخدم.</span>
              <Button variant="secondary" disabled={action.busy} onClick={() => update({ status: "IN_PROGRESS" })}><RotateCcw className="size-4" />إعادة فتح</Button>
            </div>
          )}
          <Composer key={`${ticket.status}-${ticket.messages.length}`} ticket={ticket} onDone={changed} />
        </>
      )}
    </Drawer>
  );
}

// ---------- The queue ----------

const pathFor = (view: View) => (view === "awaiting" ? "/admin/tickets?awaiting=true" : view === "all" ? "/admin/tickets" : `/admin/tickets?status=${view}`);

export function AdminTickets() {
  const [view, setView] = useState<View>("awaiting");
  const [query, setQuery] = useState("");
  const tickets = useData<TicketSummary[]>(pathFor(view));
  const counts = useData<Counts>("/admin/tickets/counts");
  const [selected, setSelected] = useState<number | null>(null);
  const refresh = () => { tickets.reload(); counts.reload(); notifyTicketsChanged(); };

  const countOf = (v: View) =>
    v === "awaiting" ? counts.data?.awaiting : v === "all" ? Object.values(counts.data?.statuses ?? {}).reduce((a, b) => a + (b ?? 0), 0) : counts.data?.statuses[v] ?? 0;

  const q = query.trim().toLowerCase().replace(/^#/, "");
  const list = (tickets.data ?? [])
    .filter((t) => !q || String(t.id) === q || t.subject.toLowerCase().includes(q) || t.author?.name.toLowerCase().includes(q) || t.author?.email.includes(q))
    // Waiting on us: urgent first, then whoever has waited longest. Elsewhere: latest first.
    .sort((a, b) =>
      view === "awaiting"
        ? Number(b.priority === "HIGH") - Number(a.priority === "HIGH") || a.lastActivityAt.localeCompare(b.lastActivityAt)
        : b.lastActivityAt.localeCompare(a.lastActivityAt),
    );

  return (
    <>
      <Card
        title="تذاكر الدعم"
        description="أنت من يحدد حالة كل تذكرة. ردود المستخدمين لا تغيّر الحالة، بل تعيد التذكرة إلى «تحتاج إجراء» حتى ترد أو تغيّر حالتها."
      >
        <div className="space-y-3">
          <div role="tablist" className="flex flex-wrap gap-1 rounded-xl bg-muted p-1 text-sm">
            {VIEWS.map(({ key, label }) => {
              const n = countOf(key);
              return (
                <button key={key} role="tab" aria-selected={view === key} onClick={() => setView(key)} className={cx("flex items-center gap-1.5 rounded-lg px-3 py-1.5", view === key && "bg-surface font-semibold shadow-sm")}>
                  {label}
                  {n !== undefined && n > 0 && <span className={cx("rounded-full px-1.5 text-[11px] font-bold", key === "awaiting" ? "bg-amber-400 text-amber-950" : "bg-line")}>{n}</span>}
                </button>
              );
            })}
          </div>
          <label className="relative block">
            <span className="sr-only">بحث</span>
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث بالعنوان أو اسم المستخدم أو بريده أو رقم التذكرة" className={cx(inputClass, "ps-9")} />
          </label>
        </div>
      </Card>

      <Card>
        <Alert>{tickets.error || counts.error}</Alert>
        {tickets.data && list.length === 0 && <Empty>{view === "awaiting" && !q ? "لا توجد تذاكر تنتظر إجراءً. أحسنت!" : "لا توجد تذاكر هنا."}</Empty>}
        <ul className="-mx-2 divide-y divide-line">
          {list.map((t) => {
            const Icon = CATEGORIES[t.category].icon;
            return (
              <li key={t.id}>
                <button type="button" onClick={() => setSelected(t.id)} className="flex w-full items-start gap-3 rounded-xl px-2 py-3.5 text-start transition hover:bg-muted/60">
                  <span className={cx("mt-0.5 grid size-10 shrink-0 place-items-center rounded-xl", t.awaitingStaff && t.status !== "CLOSED" ? "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300" : "bg-muted text-subtle")}>
                    <Icon className="size-[18px]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      {t.priority === "HIGH" && <Flag aria-label="عاجلة" className="size-4 fill-red-500 text-red-500" />}
                      <span className={cx("truncate", t.awaitingStaff ? "font-bold" : "font-medium")}>{t.subject}</span>
                      <StatusBadge status={staffBadge(t.status)} />
                      {t.awaitingStaff && t.status !== "CLOSED" && t.status !== "NEW" && <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-semibold text-amber-950">رد جديد</span>}
                    </span>
                    {t.lastMessage && (
                      <span className="mt-1 block truncate text-sm text-subtle">
                        <span className="font-medium">{t.lastMessage.fromStaff ? "الفريق" : t.author?.name}:</span> {t.lastMessage.body}
                      </span>
                    )}
                    <span className="mt-1 block text-xs text-subtle">
                      #{t.id} · {t.author?.name}{t.author && ` (${ROLE_LABELS[t.author.role]})`} · {CATEGORIES[t.category].label} · {timeAgo(t.lastActivityAt)}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </Card>
      {selected !== null && <AdminTicketView key={selected} id={selected} onChanged={refresh} onClose={() => { setSelected(null); refresh(); }} />}
    </>
  );
}
