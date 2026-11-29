"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Inbox, LifeBuoy, Lightbulb, Plus, Send } from "lucide-react";
import { api, type Role, type Ticket, type TicketCategory, type TicketStatus, type TicketSummary } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { COUNTS_CHANGED, useData } from "@/lib/use-data";
import { Alert, Button, Card, Drawer, Empty, Field, StatusBadge, cx, formatDate, inputClass, useAction } from "../ui";
import { CATEGORIES, USER_STATUS_HINT, USER_STEPS, categoriesFor, timeAgo, tipsFor, userBadge } from "./meta";
import { TicketThread } from "./thread";

// Mirrors the server's limit on tickets still being worked on.
const MAX_OPEN = 5;
const ACTIVE: TicketStatus[] = ["NEW", "IN_PROGRESS", "WAITING_USER"];

// Lets the sidebar badges refresh as soon as a ticket is read or answered.
export const notifyTicketsChanged = () => window.dispatchEvent(new Event(COUNTS_CHANGED));

// ---------- Opening a ticket ----------

function NewTicket({ role, onCreated, onCancel }: { role: Role; onCreated: (t: Ticket) => void; onCancel: () => void }) {
  const [category, setCategory] = useState<TicketCategory | null>(null);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const action = useAction();
  const tips = category ? tipsFor(category, role) : [];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!category) return;
    let created: Ticket | null = null;
    await action.run(async () => {
      created = await api<Ticket>("/tickets", { method: "POST", body: { category, subject: subject.trim(), body: body.trim() } });
    });
    if (created) onCreated(created);
  };

  return (
    <Card title="تذكرة جديدة" description="اختر نوع طلبك أولاً؛ قد تجد الحل مباشرة قبل أن تكتب." actions={<Button variant="ghost" onClick={onCancel}>إلغاء</Button>}>
      <form onSubmit={submit} className="space-y-6">
        <fieldset>
          <legend className="mb-3 text-sm font-medium">1. بماذا يتعلق طلبك؟</legend>
          <div role="radiogroup" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {categoriesFor(role).map((c) => {
              const { label, icon: Icon } = CATEGORIES[c];
              const on = category === c;
              return (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setCategory(c)}
                  className={cx(
                    "flex items-center gap-2.5 rounded-xl border p-3 text-start text-sm transition",
                    on ? "border-brand bg-brand-soft font-semibold ring-4 ring-brand/10" : "border-line bg-surface hover:border-brand/40",
                  )}
                >
                  <Icon className={cx("size-[18px] shrink-0", on ? "text-brand" : "text-subtle")} />
                  {label}
                </button>
              );
            })}
          </div>
        </fieldset>

        {category && tips.length > 0 && (
          <div className="rounded-xl bg-muted p-4">
            <p className="mb-2 flex items-center gap-2 text-sm font-semibold"><Lightbulb className="size-4 text-amber-500" />قبل أن ترسل، جرّب هذا</p>
            <ul className="space-y-1.5 text-sm leading-6 text-subtle">
              {tips.map((t) => (
                <li key={t.text} className="flex gap-2">
                  <span aria-hidden className="mt-2.5 size-1 shrink-0 rounded-full bg-subtle" />
                  <span>
                    {t.text}
                    {t.href && <> <Link href={t.href} className="font-medium text-brand hover:underline">{t.link}</Link></>}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {category && (
          <fieldset className="space-y-4">
            <legend className="mb-3 text-sm font-medium">2. اشرح ما تحتاجه</legend>
            <Field label="العنوان" value={subject} onChange={(e) => setSubject(e.target.value)} required minLength={3} maxLength={150} placeholder="جملة قصيرة تلخّص طلبك" />
            <label className="block text-sm">
              <span className="mb-1.5 block font-medium">التفاصيل</span>
              <textarea value={body} onChange={(e) => setBody(e.target.value)} required minLength={10} maxLength={5000} rows={6} className={inputClass} placeholder={CATEGORIES[category].placeholder} />
              <span className="mt-1.5 flex justify-between gap-3 text-xs text-subtle">
                <span>كلما كانت التفاصيل أوضح، جاء الرد أسرع. لا تكتب كلمة المرور أبداً.</span>
                <span dir="ltr">{body.length}/5000</span>
              </span>
            </label>
            <Alert>{action.error}</Alert>
            <Button type="submit" disabled={action.busy || subject.trim().length < 3 || body.trim().length < 10}><Send className="size-4" />{action.busy ? "جارٍ الإرسال..." : "إرسال التذكرة"}</Button>
          </fieldset>
        )}
      </form>
    </Card>
  );
}

// ---------- One ticket ----------

function Progress({ status }: { status: TicketStatus }) {
  const current = USER_STEPS.findIndex((s) => s.statuses.includes(status));
  return (
    <ol className="grid grid-cols-3 gap-2" aria-label="مراحل التذكرة">
      {USER_STEPS.map((step, i) => {
        const done = i < current || (i === current && (status === "RESOLVED" || status === "CLOSED"));
        const now = i === current && !done;
        return (
          <li key={step.label} className="space-y-1.5">
            <span className={cx("block h-1.5 rounded-full", done ? "bg-emerald-500" : now ? "bg-brand" : "bg-line")} />
            <span className={cx("flex items-center gap-1 text-xs", done || now ? "font-semibold" : "text-subtle")}>
              {done && <Check className="size-3.5 text-emerald-600" />}{step.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

const HINT_TONE: Record<TicketStatus, string> = {
  NEW: "bg-muted",
  IN_PROGRESS: "bg-muted",
  WAITING_USER: "bg-amber-100 text-amber-900 dark:bg-amber-500/15 dark:text-amber-100",
  RESOLVED: "bg-emerald-50 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-100",
  CLOSED: "bg-muted",
};

const REPLY_LABEL: Partial<Record<TicketStatus, string>> = {
  WAITING_USER: "ردك على فريق الدعم",
  RESOLVED: "لم تُحل المشكلة؟ أخبرنا بما حدث",
};

function TicketView({ id, onClose, onNew }: { id: number; onClose: () => void; onNew: () => void }) {
  const { data: ticket, error, reload } = useData<Ticket>(`/tickets/${id}`);
  const [body, setBody] = useState("");
  const action = useAction();
  // The student already answered what the team asked for.
  const answered = ticket?.status === "WAITING_USER" && ticket.messages.findLast((m) => m.kind === "MESSAGE")?.fromStaff === false;
  const send = () =>
    action.run(() => api(`/tickets/${id}/messages`, { method: "POST", body: { body: body.trim() } })).then((ok) => {
      if (ok) { setBody(""); reload(); notifyTicketsChanged(); }
    });

  return (
    <Drawer title={ticket?.subject ?? "التذكرة"} onClose={onClose}>
      <Alert>{error}</Alert>
      {!ticket && !error && <p className="text-sm text-subtle">جارٍ التحميل...</p>}
      {ticket && (
        <>
          <div className="space-y-4">
            <p className="flex flex-wrap items-center gap-2 text-xs text-subtle">
              <StatusBadge status={userBadge(ticket.status)} />
              <span className="rounded-full bg-muted px-2.5 py-0.5">{CATEGORIES[ticket.category].label}</span>
              <span>تذكرة #{ticket.id} · فُتحت في {formatDate(ticket.createdAt)}</span>
            </p>
            {ticket.status !== "CLOSED" && <Progress status={ticket.status} />}
            {answered
              ? <p className="rounded-xl bg-muted p-3.5 text-sm leading-6">وصل ردك إلى فريق الدعم، وسيكمل العمل على تذكرتك.</p>
              : <p className={cx("rounded-xl p-3.5 text-sm leading-6", HINT_TONE[ticket.status])}>{USER_STATUS_HINT[ticket.status]}</p>}
          </div>

          <TicketThread ticket={ticket} staffView={false} />

          {ticket.status === "CLOSED" ? (
            <div className="rounded-xl border border-line p-4 text-center">
              <Button onClick={onNew}><Plus className="size-4" />فتح تذكرة جديدة</Button>
            </div>
          ) : (
            <div className="space-y-2 border-t border-line pt-4">
              <label className="block text-sm">
                <span className="mb-1.5 block font-medium">{(!answered && REPLY_LABEL[ticket.status]) || "إضافة معلومة أو سؤال"}</span>
                <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} maxLength={5000} className={inputClass} placeholder="اكتب ردك هنا" />
              </label>
              <Alert>{action.error}</Alert>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-subtle">يصل ردك إلى فريق الدعم مباشرة.</span>
                <Button disabled={action.busy || body.trim().length < 2} onClick={send}><Send className="size-4" />إرسال</Button>
              </div>
            </div>
          )}
        </>
      )}
    </Drawer>
  );
}

// ---------- The list ----------

function TicketRow({ t, onOpen }: { t: TicketSummary; onOpen: () => void }) {
  const Icon = CATEGORIES[t.category].icon;
  return (
    <li>
      <button type="button" onClick={onOpen} className="flex w-full items-start gap-3 rounded-xl px-2 py-3.5 text-start transition hover:bg-muted/60">
        <span className="relative mt-0.5 grid size-10 shrink-0 place-items-center rounded-xl bg-muted text-subtle">
          <Icon className="size-[18px]" />
          {t.unreadByUser && <span aria-hidden className="absolute -end-0.5 -top-0.5 size-3 rounded-full bg-brand ring-2 ring-surface" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className={cx("truncate", t.unreadByUser ? "font-bold" : "font-medium")}>{t.subject}</span>
            <StatusBadge status={userBadge(t.status)} />
            {t.unreadByUser && <span className="rounded-full bg-brand px-2 py-0.5 text-[11px] font-semibold text-white">تحديث جديد</span>}
          </span>
          {t.lastMessage && (
            <span className="mt-1 block truncate text-sm text-subtle">
              <span className="font-medium">{t.lastMessage.fromStaff ? "فريق الدعم" : "أنت"}:</span> {t.lastMessage.body}
            </span>
          )}
          <span className="mt-1 block text-xs text-subtle">{CATEGORIES[t.category].label} · #{t.id} · {timeAgo(t.lastActivityAt)}</span>
        </span>
        <ArrowLeft className="mt-3 size-4 shrink-0 text-subtle" />
      </button>
    </li>
  );
}

export function SupportTickets() {
  const { user } = useAuth();
  const tickets = useData<TicketSummary[]>("/tickets");
  const [composing, setComposing] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [showDoneChoice, setShowDone] = useState<boolean | null>(null);

  const list = tickets.data ?? [];
  const active = list.filter((t) => ACTIVE.includes(t.status));
  const done = list.filter((t) => !ACTIVE.includes(t.status));
  // Waiting on the student only until they answer; the team then decides the next status.
  const waiting = active.filter((t) => t.status === "WAITING_USER" && t.lastMessage?.fromStaff);
  const full = active.length >= MAX_OPEN;
  // Older tickets stay folded unless one of them has news.
  const showDone = showDoneChoice ?? done.some((t) => t.unreadByUser);
  if (!user) return null;

  const startNew = () => { setSelected(null); setComposing(true); };
  const closeView = () => { setSelected(null); tickets.reload(); notifyTicketsChanged(); };

  return (
    <>
      <section className="rounded-3xl bg-gradient-to-l from-blue-700 to-blue-900 p-6 text-white sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="flex items-center gap-2 text-xl font-bold"><LifeBuoy className="size-6" />الدعم الفني</h2>
            <p className="mt-2 text-sm leading-7 text-blue-50/90">
              مشكلة في المنصة، أو سؤال عن خطتك أو تقاريرك أو التقديم؟ افتح تذكرة، ويتابعها فريق وحدة التدريب معك هنا خطوة بخطوة.
            </p>
          </div>
          {!composing && (
            <button
              type="button"
              disabled={full}
              onClick={startNew}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-blue-900 transition hover:bg-blue-50 disabled:opacity-60"
            >
              <Plus className="size-4" />تذكرة جديدة
            </button>
          )}
        </div>
        <ol className="mt-6 grid gap-3 text-sm sm:grid-cols-3">
          {["ترسل طلبك ويصل لفريق الدعم", "يعمل الفريق عليه، وقد يطلب منك معلومة", "يخبرك بالحل، وتستطيع المتابعة إن لزم"].map((s, i) => (
            <li key={s} className="flex items-center gap-3 rounded-xl bg-white/10 p-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-white/20 text-xs font-bold">{i + 1}</span>{s}
            </li>
          ))}
        </ol>
      </section>

      {full && !composing && <Alert tone="amber">لديك {MAX_OPEN} تذاكر قيد المعالجة. يمكنك فتح تذكرة جديدة بعد حل إحداها، أو أضف سؤالك في تذكرة قائمة.</Alert>}

      {waiting.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100">
          <span><b>فريق الدعم ينتظر ردك</b> على {waiting.length === 1 ? "تذكرة واحدة" : `${waiting.length} تذاكر`} ليكمل العمل عليها.</span>
          <Button variant="secondary" onClick={() => setSelected(waiting[0].id)}>عرض التذكرة</Button>
        </div>
      )}

      {composing && (
        <NewTicket
          role={user.role}
          onCancel={() => setComposing(false)}
          onCreated={(t) => { setComposing(false); tickets.reload(); setSelected(t.id); }}
        />
      )}

      <Alert>{tickets.error}</Alert>
      <Card title={`تذاكر جارية (${active.length})`}>
        {tickets.data && active.length === 0 && (
          <Empty>
            <Inbox className="mx-auto mb-2 size-8 text-subtle/60" />
            لا توجد تذاكر جارية. إن واجهتك مشكلة أو كان لديك سؤال، افتح تذكرة جديدة.
          </Empty>
        )}
        <ul className="-mx-2 divide-y divide-line">{active.map((t) => <TicketRow key={t.id} t={t} onOpen={() => setSelected(t.id)} />)}</ul>
      </Card>

      {done.length > 0 && (
        <Card title={`محلولة ومغلقة (${done.length})`} actions={<Button variant="ghost" onClick={() => setShowDone(!showDone)}>{showDone ? "إخفاء" : "عرض"}</Button>}>
          {showDone
            ? <ul className="-mx-2 divide-y divide-line">{done.map((t) => <TicketRow key={t.id} t={t} onOpen={() => setSelected(t.id)} />)}</ul>
            : <p className="text-sm text-subtle">{done.some((t) => t.unreadByUser) ? "فيها تحديث جديد لم تطّلع عليه." : "تذاكرك السابقة محفوظة هنا للرجوع إليها."}</p>}
        </Card>
      )}

      {selected !== null && <TicketView key={selected} id={selected} onClose={closeView} onNew={() => { closeView(); startNew(); }} />}
    </>
  );
}
