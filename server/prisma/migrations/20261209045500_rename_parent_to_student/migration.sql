-- Rename Role enum value PARENT -> STUDENT in place (preserves existing rows and default)
ALTER TYPE "Role" RENAME VALUE 'PARENT' TO 'STUDENT';

-- Rename table parent_profiles -> student_profiles and its constraints/indexes
ALTER TABLE "parent_profiles" RENAME TO "student_profiles";
ALTER TABLE "student_profiles" RENAME CONSTRAINT "parent_profiles_pkey" TO "student_profiles_pkey";
ALTER TABLE "student_profiles" RENAME CONSTRAINT "parent_profiles_user_id_fkey" TO "student_profiles_user_id_fkey";
ALTER INDEX "parent_profiles_user_id_key" RENAME TO "student_profiles_user_id_key";
ALTER SEQUENCE "parent_profiles_id_seq" RENAME TO "student_profiles_id_seq";

-- Rename column & FK on tutoring_requests
ALTER TABLE "tutoring_requests" RENAME COLUMN "parent_id" TO "student_id";
ALTER TABLE "tutoring_requests" RENAME CONSTRAINT "tutoring_requests_parent_id_fkey" TO "tutoring_requests_student_id_fkey";

-- Rename column & FK on classes
ALTER TABLE "classes" RENAME COLUMN "parent_id" TO "student_id";
ALTER TABLE "classes" RENAME CONSTRAINT "classes_parent_id_fkey" TO "classes_student_id_fkey";
