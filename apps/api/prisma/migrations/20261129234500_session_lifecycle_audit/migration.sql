CREATE TYPE "SessionAuditAction" AS ENUM (
  'SESSION_CREATED',
  'SESSION_LOGGED_OUT',
  'SESSION_EXPIRED',
  'SESSION_REVOKED',
  'OTHER_SESSIONS_CLOSED'
);

CREATE TABLE "session_audit_events" (
  "id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "session_id" UUID NOT NULL,
  "action" "SessionAuditAction" NOT NULL,
  "revocation_reason" "SessionRevocationReason",
  "occurred_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "session_audit_events_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "session_audit_events_user_id_occurred_at_idx"
  ON "session_audit_events"("user_id", "occurred_at");
CREATE INDEX "session_audit_events_session_id_occurred_at_idx"
  ON "session_audit_events"("session_id", "occurred_at");
CREATE INDEX "session_audit_events_occurred_at_idx"
  ON "session_audit_events"("occurred_at");

ALTER TABLE "session_audit_events"
  ADD CONSTRAINT "session_audit_events_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
