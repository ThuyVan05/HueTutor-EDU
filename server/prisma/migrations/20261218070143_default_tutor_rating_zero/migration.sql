-- AlterTable
ALTER TABLE "tutor_profiles" ADD COLUMN     "total_reviews" INTEGER NOT NULL DEFAULT 0,
ALTER COLUMN "reputation_score" SET DEFAULT 0;
