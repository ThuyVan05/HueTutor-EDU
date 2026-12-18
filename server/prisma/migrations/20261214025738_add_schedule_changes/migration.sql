-- CreateEnum
CREATE TYPE "ScheduleChangeStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "schedule_changes" (
    "id" SERIAL NOT NULL,
    "class_id" INTEGER NOT NULL,
    "requester_role" "Role" NOT NULL,
    "original_date" TIMESTAMP(3) NOT NULL,
    "makeup_date" TIMESTAMP(3) NOT NULL,
    "makeup_shift" "ShiftType" NOT NULL,
    "reason" TEXT NOT NULL,
    "status" "ScheduleChangeStatus" NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "schedule_changes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "schedule_changes_class_id_status_idx" ON "schedule_changes"("class_id", "status");

-- AddForeignKey
ALTER TABLE "schedule_changes" ADD CONSTRAINT "schedule_changes_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
