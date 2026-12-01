CREATE TYPE "OccurrenceStatus" AS ENUM (
  'OPEN',
  'UNDER_REVIEW',
  'DECIDED',
  'UNDER_REVISION',
  'CLOSED'
);
CREATE TYPE "OccurrenceResult" AS ENUM (
  'PROCEDENT',
  'PARTIALLY_PROCEDENT',
  'UNFOUNDED',
  'INCONCLUSIVE'
);
CREATE TYPE "OccurrenceResponsibleParty" AS ENUM ('CLIENT', 'PROVIDER');
CREATE TYPE "OccurrenceConflictStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
CREATE TYPE "OccurrenceAuditAction" AS ENUM (
  'OPENED',
  'RESPONSE_RECEIVED',
  'MESSAGE_ADDED',
  'ASSIGNED',
  'REASSIGNED',
  'CONFLICT_DECLARED',
  'CONFLICT_REVIEWED',
  'DUPLICATE_LINKED',
  'DECISION_RECORDED',
  'REVIEW_REQUESTED',
  'REVIEW_DECIDED',
  'CLOSED',
  'CONTENT_MODERATED',
  'REFUND_CREATED',
  'REFUND_CONFIRMED',
  'REFUND_FAILED'
);

ALTER TABLE "contract_refunds"
  ADD COLUMN "occurrence_id" UUID;
ALTER TABLE "contract_refunds"
  ADD CONSTRAINT "contract_refunds_single_origin_check"
    CHECK (("cancellation_id" IS NOT NULL AND "occurrence_id" IS NULL) OR ("cancellation_id" IS NULL AND "occurrence_id" IS NOT NULL));

CREATE TABLE "occurrences" (
  "id" UUID NOT NULL,
  "contract_id" UUID NOT NULL,
  "opened_by_id" UUID NOT NULL,
  "counterparty_id" UUID NOT NULL,
  "reason" VARCHAR(160) NOT NULL,
  "description" VARCHAR(5000) NOT NULL,
  "status" "OccurrenceStatus" NOT NULL DEFAULT 'OPEN',
  "response_due_at" TIMESTAMPTZ(3) NOT NULL,
  "counterparty_responded_at" TIMESTAMPTZ(3),
  "assigned_admin_id" UUID,
  "decision_result" "OccurrenceResult",
  "decision_responsible_party" "OccurrenceResponsibleParty",
  "decision_reason" VARCHAR(5000),
  "decided_by_id" UUID,
  "decision_published_at" TIMESTAMPTZ(3),
  "review_requested_by_id" UUID,
  "review_request_reason" VARCHAR(3000),
  "review_requested_at" TIMESTAMPTZ(3),
  "review_result" "OccurrenceResult",
  "review_responsible_party" "OccurrenceResponsibleParty",
  "review_decision_reason" VARCHAR(5000),
  "reviewed_by_id" UUID,
  "reviewed_at" TIMESTAMPTZ(3),
  "closed_at" TIMESTAMPTZ(3),
  "duplicate_of_id" UUID,
  "duplicate_reason" VARCHAR(1000),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "occurrences_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "occurrences_reason_check" CHECK (length(trim("reason")) BETWEEN 1 AND 160),
  CONSTRAINT "occurrences_description_check" CHECK (length(trim("description")) BETWEEN 1 AND 5000),
  CONSTRAINT "occurrences_decision_consistency_check"
    CHECK (("decision_result" IS NULL AND "decision_responsible_party" IS NULL AND "decided_by_id" IS NULL AND "decision_published_at" IS NULL) OR ("decision_result" IS NOT NULL AND "decided_by_id" IS NOT NULL AND "decision_published_at" IS NOT NULL)),
  CONSTRAINT "occurrences_decision_responsible_party_check"
    CHECK (("decision_result" IN ('PROCEDENT', 'PARTIALLY_PROCEDENT') AND "decision_responsible_party" IS NOT NULL) OR ("decision_result" IN ('UNFOUNDED', 'INCONCLUSIVE') AND "decision_responsible_party" IS NULL) OR "decision_result" IS NULL),
  CONSTRAINT "occurrences_review_consistency_check"
    CHECK (("review_requested_at" IS NULL AND "review_requested_by_id" IS NULL AND "review_request_reason" IS NULL) OR ("review_requested_at" IS NOT NULL AND "review_requested_by_id" IS NOT NULL AND length(trim("review_request_reason")) > 0)),
  CONSTRAINT "occurrences_review_decision_consistency_check"
    CHECK (("review_result" IS NULL AND "review_responsible_party" IS NULL AND "reviewed_by_id" IS NULL AND "reviewed_at" IS NULL) OR ("review_result" IS NOT NULL AND "reviewed_by_id" IS NOT NULL AND "reviewed_at" IS NOT NULL)),
  CONSTRAINT "occurrences_review_responsible_party_check"
    CHECK (("review_result" IN ('PROCEDENT', 'PARTIALLY_PROCEDENT') AND "review_responsible_party" IS NOT NULL) OR ("review_result" IN ('UNFOUNDED', 'INCONCLUSIVE') AND "review_responsible_party" IS NULL) OR "review_result" IS NULL),
  CONSTRAINT "occurrences_closed_at_consistency_check"
    CHECK (("status" = 'CLOSED' AND "closed_at" IS NOT NULL) OR ("status" <> 'CLOSED' AND "closed_at" IS NULL)),
  CONSTRAINT "occurrences_duplicate_of_id_fkey"
    FOREIGN KEY ("duplicate_of_id") REFERENCES "occurrences"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "occurrences_contract_id_fkey"
    FOREIGN KEY ("contract_id") REFERENCES "contracts"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "occurrences_opened_by_id_fkey"
    FOREIGN KEY ("opened_by_id") REFERENCES "users"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "occurrences_counterparty_id_fkey"
    FOREIGN KEY ("counterparty_id") REFERENCES "users"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "occurrences_assigned_admin_id_fkey"
    FOREIGN KEY ("assigned_admin_id") REFERENCES "users"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "occurrences_decided_by_id_fkey"
    FOREIGN KEY ("decided_by_id") REFERENCES "users"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "occurrences_review_requested_by_id_fkey"
    FOREIGN KEY ("review_requested_by_id") REFERENCES "users"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "occurrences_reviewed_by_id_fkey"
    FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "occurrence_messages" (
  "id" UUID NOT NULL,
  "occurrence_id" UUID NOT NULL,
  "author_id" UUID NOT NULL,
  "body" VARCHAR(5000) NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "hidden_at" TIMESTAMPTZ(3),
  "hidden_by_admin_id" UUID,
  "moderation_reason" VARCHAR(1000),
  CONSTRAINT "occurrence_messages_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "occurrence_messages_body_check" CHECK (length(trim("body")) BETWEEN 1 AND 5000),
  CONSTRAINT "occurrence_messages_moderation_check"
    CHECK (("hidden_at" IS NULL AND "hidden_by_admin_id" IS NULL AND "moderation_reason" IS NULL) OR ("hidden_at" IS NOT NULL AND "hidden_by_admin_id" IS NOT NULL AND length(trim("moderation_reason")) > 0)),
  CONSTRAINT "occurrence_messages_occurrence_id_fkey"
    FOREIGN KEY ("occurrence_id") REFERENCES "occurrences"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "occurrence_messages_author_id_fkey"
    FOREIGN KEY ("author_id") REFERENCES "users"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "occurrence_messages_hidden_by_admin_id_fkey"
    FOREIGN KEY ("hidden_by_admin_id") REFERENCES "users"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "occurrence_attachments" (
  "id" UUID NOT NULL,
  "message_id" UUID NOT NULL,
  "uploaded_by_id" UUID NOT NULL,
  "original_name" VARCHAR(255) NOT NULL,
  "mime_type" VARCHAR(100) NOT NULL,
  "size_bytes" INTEGER NOT NULL,
  "content" BYTEA NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "occurrence_attachments_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "occurrence_attachments_size_check" CHECK ("size_bytes" BETWEEN 1 AND 5242880),
  CONSTRAINT "occurrence_attachments_type_check" CHECK ("mime_type" IN ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')),
  CONSTRAINT "occurrence_attachments_message_id_fkey"
    FOREIGN KEY ("message_id") REFERENCES "occurrence_messages"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "occurrence_attachments_uploaded_by_id_fkey"
    FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "occurrence_audits" (
  "id" UUID NOT NULL,
  "occurrence_id" UUID NOT NULL,
  "actor_id" UUID NOT NULL,
  "action" "OccurrenceAuditAction" NOT NULL,
  "reason" VARCHAR(5000),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "occurrence_audits_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "occurrence_audits_occurrence_id_fkey"
    FOREIGN KEY ("occurrence_id") REFERENCES "occurrences"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "occurrence_audits_actor_id_fkey"
    FOREIGN KEY ("actor_id") REFERENCES "users"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "occurrences_contract_created_idx"
  ON "occurrences"("contract_id", "created_at");
CREATE INDEX "occurrences_counterparty_status_due_idx"
  ON "occurrences"("counterparty_id", "status", "response_due_at");
CREATE INDEX "occurrences_assigned_status_created_idx"
  ON "occurrences"("assigned_admin_id", "status", "created_at");
CREATE INDEX "occurrences_status_created_idx"
  ON "occurrences"("status", "created_at");
CREATE INDEX "occurrence_messages_occurrence_created_idx"
  ON "occurrence_messages"("occurrence_id", "created_at");
CREATE INDEX "occurrence_attachments_message_created_idx"
  ON "occurrence_attachments"("message_id", "created_at");
CREATE INDEX "occurrence_audits_occurrence_created_idx"
  ON "occurrence_audits"("occurrence_id", "created_at");
CREATE INDEX "occurrence_audits_actor_created_idx"
  ON "occurrence_audits"("actor_id", "created_at");
ALTER TABLE "contract_refunds"
  ADD CONSTRAINT "contract_refunds_occurrence_id_fkey"
    FOREIGN KEY ("occurrence_id") REFERENCES "occurrences"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE UNIQUE INDEX "contract_refunds_occurrence_id_key"
  ON "contract_refunds"("occurrence_id");


CREATE TABLE "occurrence_assignments" (
  "id" UUID NOT NULL,
  "occurrence_id" UUID NOT NULL,
  "previous_admin_id" UUID,
  "new_admin_id" UUID NOT NULL,
  "actor_id" UUID NOT NULL,
  "reason" VARCHAR(1000) NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "occurrence_assignments_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "occurrence_assignments_reason_check" CHECK (length(trim("reason")) BETWEEN 1 AND 1000),
  CONSTRAINT "occurrence_assignments_occurrence_id_fkey"
    FOREIGN KEY ("occurrence_id") REFERENCES "occurrences"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "occurrence_assignments_previous_admin_id_fkey"
    FOREIGN KEY ("previous_admin_id") REFERENCES "users"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "occurrence_assignments_new_admin_id_fkey"
    FOREIGN KEY ("new_admin_id") REFERENCES "users"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "occurrence_assignments_actor_id_fkey"
    FOREIGN KEY ("actor_id") REFERENCES "users"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "occurrence_conflicts" (
  "id" UUID NOT NULL,
  "occurrence_id" UUID NOT NULL,
  "administrator_id" UUID NOT NULL,
  "reason" VARCHAR(2000) NOT NULL,
  "status" "OccurrenceConflictStatus" NOT NULL DEFAULT 'PENDING',
  "reviewed_by_id" UUID,
  "review_reason" VARCHAR(2000),
  "reviewed_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "occurrence_conflicts_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "occurrence_conflicts_reason_check" CHECK (length(trim("reason")) BETWEEN 1 AND 2000),
  CONSTRAINT "occurrence_conflicts_review_consistency_check"
    CHECK (("status" = 'PENDING' AND "reviewed_by_id" IS NULL AND "review_reason" IS NULL AND "reviewed_at" IS NULL) OR ("status" <> 'PENDING' AND "reviewed_by_id" IS NOT NULL AND length(trim("review_reason")) > 0 AND "reviewed_at" IS NOT NULL)),
  CONSTRAINT "occurrence_conflicts_occurrence_id_fkey"
    FOREIGN KEY ("occurrence_id") REFERENCES "occurrences"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "occurrence_conflicts_administrator_id_fkey"
    FOREIGN KEY ("administrator_id") REFERENCES "users"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "occurrence_conflicts_reviewed_by_id_fkey"
    FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "occurrence_assignments_occurrence_created_idx"
  ON "occurrence_assignments"("occurrence_id", "created_at");
CREATE INDEX "occurrence_assignments_new_admin_created_idx"
  ON "occurrence_assignments"("new_admin_id", "created_at");
CREATE INDEX "occurrence_conflicts_occurrence_status_created_idx"
  ON "occurrence_conflicts"("occurrence_id", "status", "created_at");
CREATE INDEX "occurrence_conflicts_admin_status_created_idx"
  ON "occurrence_conflicts"("administrator_id", "status", "created_at");

CREATE UNIQUE INDEX "occurrence_conflicts_one_pending_per_admin_idx"
  ON "occurrence_conflicts"("occurrence_id", "administrator_id")
  WHERE "status" = 'PENDING';
