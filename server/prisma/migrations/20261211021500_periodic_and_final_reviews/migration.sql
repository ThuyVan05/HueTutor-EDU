-- CreateEnum
CREATE TYPE "ReviewType" AS ENUM ('PERIODIC', 'FINAL');

-- DropIndex (allow multiple periodic reviews per class per reviewer)
DROP INDEX "reviews_class_id_reviewer_id_key";

-- AlterTable
ALTER TABLE "reviews"
  ADD COLUMN "review_type" "ReviewType" NOT NULL DEFAULT 'PERIODIC',
  ADD COLUMN "period_label" TEXT;

-- CreateIndex
CREATE INDEX "reviews_class_id_reviewer_id_idx" ON "reviews"("class_id", "reviewer_id");
