-- CreateEnum
CREATE TYPE "ApplicationStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED');

-- CreateTable
CREATE TABLE "request_applications" (
    "id" SERIAL NOT NULL,
    "request_id" INTEGER NOT NULL,
    "tutor_id" INTEGER NOT NULL,
    "message" TEXT,
    "status" "ApplicationStatus" NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "request_applications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "request_applications_request_id_status_idx" ON "request_applications"("request_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "request_applications_request_id_tutor_id_key" ON "request_applications"("request_id", "tutor_id");

-- AddForeignKey
ALTER TABLE "request_applications" ADD CONSTRAINT "request_applications_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "tutoring_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "request_applications" ADD CONSTRAINT "request_applications_tutor_id_fkey" FOREIGN KEY ("tutor_id") REFERENCES "tutor_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
