-- Support tickets move to an admin-controlled workflow: messages no longer
-- change the status, the team sees what needs action, and the user sees
-- what is new. Existing tickets keep their meaning.

-- New categories (the old ones stay).
ALTER TYPE "TicketCategory" ADD VALUE IF NOT EXISTS 'ACCOUNT';
ALTER TYPE "TicketCategory" ADD VALUE IF NOT EXISTS 'PLAN';
ALTER TYPE "TicketCategory" ADD VALUE IF NOT EXISTS 'OPPORTUNITIES';
ALTER TYPE "TicketCategory" ADD VALUE IF NOT EXISTS 'REPORTS';

-- Statuses: OPEN (waiting on the team) -> NEW, ANSWERED (waiting on the user) -> WAITING_USER.
CREATE TYPE "TicketStatus_new" AS ENUM ('NEW', 'IN_PROGRESS', 'WAITING_USER', 'RESOLVED', 'CLOSED');
ALTER TABLE "tickets" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "tickets" ALTER COLUMN "status" TYPE "TicketStatus_new" USING (
  CASE "status"::text WHEN 'OPEN' THEN 'NEW' WHEN 'ANSWERED' THEN 'WAITING_USER' ELSE 'CLOSED' END
)::"TicketStatus_new";
DROP TYPE "TicketStatus";
ALTER TYPE "TicketStatus_new" RENAME TO "TicketStatus";
ALTER TABLE "tickets" ALTER COLUMN "status" SET DEFAULT 'NEW';

CREATE TYPE "TicketPriority" AS ENUM ('NORMAL', 'HIGH');
CREATE TYPE "TicketEntryKind" AS ENUM ('MESSAGE', 'STATUS', 'NOTE');

ALTER TABLE "tickets"
  ADD COLUMN "priority" "TicketPriority" NOT NULL DEFAULT 'NORMAL',
  ADD COLUMN "awaiting_staff" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "unread_by_user" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "last_activity_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE "ticket_messages"
  ADD COLUMN "kind" "TicketEntryKind" NOT NULL DEFAULT 'MESSAGE',
  ADD COLUMN "status" "TicketStatus";

-- A ticket the team already answered and the user followed up on is in progress, not new.
UPDATE "tickets" t SET "status" = 'IN_PROGRESS'
  WHERE t."status" = 'NEW' AND EXISTS (SELECT 1 FROM "ticket_messages" m WHERE m."ticket_id" = t."id" AND m."from_staff");
-- Only tickets that were waiting on the team need action; activity starts from the last change.
UPDATE "tickets" SET "awaiting_staff" = ("status" IN ('NEW', 'IN_PROGRESS')), "last_activity_at" = "updated_at";

CREATE INDEX "tickets_awaiting_staff_idx" ON "tickets"("awaiting_staff");
