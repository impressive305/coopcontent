"use client";

import { ArrowLeftRight, Headset, Lock, UserRound } from "lucide-react";
import type { Ticket, TicketEntry } from "@/lib/api";
import { cx } from "../ui";
import { STATUS_LABELS, USER_STATUS_LABELS, dateTime } from "./meta";

// The conversation of one ticket, oldest first: messages, status changes, and
// (for the team) internal notes. Everything is rendered as plain text; React
// escapes it and nothing here is ever treated as HTML.
export function TicketThread({ ticket, staffView }: { ticket: Ticket; staffView: boolean }) {
  return (
    <ol className="space-y-4" aria-label="سجل التذكرة">
      {ticket.messages.map((m) => <Entry key={m.id} entry={m} ticket={ticket} staffView={staffView} />)}
    </ol>
  );
}

function Entry({ entry: m, ticket, staffView }: { entry: TicketEntry; ticket: Ticket; staffView: boolean }) {
  if (m.kind === "STATUS" && m.status) {
    const label = (staffView ? STATUS_LABELS : USER_STATUS_LABELS)[m.status];
    return (
      <li className="flex items-center gap-3 text-xs text-subtle">
        <span className="h-px flex-1 bg-line" />
        <span className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1">
          <ArrowLeftRight className="size-3.5" />
          {staffView && m.author ? `${m.author.name} غيّر` : "غيّر فريق الدعم"} الحالة إلى <b className="font-semibold text-foreground">{label}</b>
          <span>· {dateTime(m.createdAt)}</span>
        </span>
        <span className="h-px flex-1 bg-line" />
      </li>
    );
  }

  if (m.kind === "NOTE") {
    return (
      <li className="rounded-2xl border border-dashed border-amber-400/70 bg-amber-50 px-4 py-3 text-sm dark:bg-amber-500/10">
        <p className="mb-1 flex items-center gap-1.5 text-xs font-medium text-amber-800 dark:text-amber-200">
          <Lock className="size-3.5" />ملاحظة داخلية · {m.author?.name ?? "مستخدم محذوف"} · {dateTime(m.createdAt)}
        </p>
        <p className="whitespace-pre-line break-words leading-7">{m.body}</p>
      </li>
    );
  }

  // The side of the thread follows who is reading: your own messages sit on the start side.
  const mine = m.fromStaff === staffView;
  const who = m.fromStaff
    ? staffView && m.author ? `${m.author.name} · فريق الدعم` : "فريق الدعم"
    : staffView ? ticket.author?.name ?? "المستخدم" : "أنت";
  return (
    <li className={cx("flex gap-3", !mine && "flex-row-reverse")}>
      <span className={cx("grid size-8 shrink-0 place-items-center rounded-full", m.fromStaff ? "bg-brand text-white" : "bg-muted text-subtle")}>
        {m.fromStaff ? <Headset className="size-4" /> : <UserRound className="size-4" />}
      </span>
      <div className={cx("min-w-0 max-w-[85%] rounded-2xl px-4 py-3 text-sm", m.fromStaff ? "bg-brand-soft" : "border border-line bg-surface")}>
        <p className="mb-1 text-xs font-medium text-subtle">{who} · {dateTime(m.createdAt)}</p>
        <p className="whitespace-pre-line break-words leading-7">{m.body}</p>
      </div>
    </li>
  );
}
