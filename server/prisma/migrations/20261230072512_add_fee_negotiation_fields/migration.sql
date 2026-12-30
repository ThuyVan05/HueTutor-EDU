-- AlterTable
ALTER TABLE "classes" ADD COLUMN     "pending_rate_proposal" JSONB;

-- AlterTable
ALTER TABLE "request_applications" ADD COLUMN     "proposed_rate" INTEGER;
