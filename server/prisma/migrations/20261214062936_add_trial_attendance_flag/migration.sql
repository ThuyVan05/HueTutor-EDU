-- AlterTable
ALTER TABLE "attendance_logs" ADD COLUMN     "is_trial" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "classes" ADD COLUMN     "trial_confirmed" BOOLEAN NOT NULL DEFAULT false;
