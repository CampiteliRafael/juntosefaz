CREATE TYPE "CancellationType" AS ENUM (
  'CLIENT_WITHDRAWAL',
  'PROVIDER_WITHDRAWAL',
  'MUTUAL_AGREEMENT'
);
CREATE TYPE "CancellationStatus" AS ENUM (
  'PENDING',
  'CONFIRMED',
  'REJECTED',
  'WITHDRAWN'
);
CREATE TYPE "ContractRefundStatus" AS ENUM (
  'PENDING',
  'PROCESSING',
  'REFUNDED',
  'FAILED'
);

CREATE TABLE "contract_cancellations" (
  "id" UUID NOT NULL,
  "contract_id" UUID NOT NULL,
  "requested_by_id" UUID NOT NULL,
  "counterparty_id" UUID NOT NULL,
  "type" "CancellationType" NOT NULL,
  "status" "CancellationStatus" NOT NULL DEFAULT 'PENDING',
  "reason" VARCHAR(1000) NOT NULL,
  "agreed_refund_amount_cents" INTEGER,
  "requested_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "responded_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "contract_cancellations_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "contract_cancellations_reason_check"
    CHECK (length(trim("reason")) BETWEEN 1 AND 1000),
  CONSTRAINT "contract_cancellations_refund_nonnegative_check"
    CHECK ("agreed_refund_amount_cents" IS NULL OR "agreed_refund_amount_cents" >= 0),
  CONSTRAINT "contract_cancellations_response_consistency_check"
    CHECK (("status" = 'PENDING' AND "responded_at" IS NULL) OR ("status" <> 'PENDING' AND "responded_at" IS NOT NULL)),
  CONSTRAINT "contract_cancellations_contract_id_fkey"
    FOREIGN KEY ("contract_id") REFERENCES "contracts"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "contract_cancellations_requested_by_id_fkey"
    FOREIGN KEY ("requested_by_id") REFERENCES "users"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "contract_cancellations_counterparty_id_fkey"
    FOREIGN KEY ("counterparty_id") REFERENCES "users"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "contract_refunds" (
  "id" UUID NOT NULL,
  "contract_id" UUID NOT NULL,
  "cancellation_id" UUID,
  "requested_by_id" UUID NOT NULL,
  "amount_cents" INTEGER NOT NULL,
  "reason" VARCHAR(1000) NOT NULL,
  "status" "ContractRefundStatus" NOT NULL DEFAULT 'PENDING',
  "gateway_reference" VARCHAR(160) NOT NULL,
  "gateway_refund_id" VARCHAR(160),
  "gateway_status" VARCHAR(32),
  "environment" VARCHAR(16) NOT NULL DEFAULT 'staging',
  "simulated" BOOLEAN NOT NULL DEFAULT TRUE,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  "completed_at" TIMESTAMPTZ(3),
  CONSTRAINT "contract_refunds_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "contract_refunds_amount_positive_check" CHECK ("amount_cents" > 0),
  CONSTRAINT "contract_refunds_reason_check" CHECK (length(trim("reason")) BETWEEN 1 AND 1000),
  CONSTRAINT "contract_refunds_staging_only_check" CHECK ("environment" = 'staging' AND "simulated" = TRUE),
  CONSTRAINT "contract_refunds_completion_consistency_check"
    CHECK (("status" = 'REFUNDED' AND "completed_at" IS NOT NULL) OR ("status" <> 'REFUNDED' AND "completed_at" IS NULL)),
  CONSTRAINT "contract_refunds_contract_id_fkey"
    FOREIGN KEY ("contract_id") REFERENCES "contracts"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "contract_refunds_cancellation_id_fkey"
    FOREIGN KEY ("cancellation_id") REFERENCES "contract_cancellations"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "contract_refunds_requested_by_id_fkey"
    FOREIGN KEY ("requested_by_id") REFERENCES "users"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "contract_cancellations_one_pending_per_contract_idx"
  ON "contract_cancellations"("contract_id")
  WHERE "status" = 'PENDING';
CREATE INDEX "contract_cancellations_contract_requested_idx"
  ON "contract_cancellations"("contract_id", "requested_at");
CREATE INDEX "contract_cancellations_counterparty_status_requested_idx"
  ON "contract_cancellations"("counterparty_id", "status", "requested_at");
CREATE UNIQUE INDEX "contract_refunds_cancellation_id_key"
  ON "contract_refunds"("cancellation_id");
CREATE UNIQUE INDEX "contract_refunds_gateway_reference_key"
  ON "contract_refunds"("gateway_reference");
CREATE INDEX "contract_refunds_contract_created_idx"
  ON "contract_refunds"("contract_id", "created_at");
CREATE INDEX "contract_refunds_status_created_idx"
  ON "contract_refunds"("status", "created_at");
