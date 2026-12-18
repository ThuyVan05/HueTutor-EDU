-- Expand ShiftType enum from 3 shifts to 6 detailed time slots safely
BEGIN;

CREATE TYPE "ShiftType_new" AS ENUM (
  'MORNING_1',
  'MORNING_2',
  'AFTERNOON_1',
  'AFTERNOON_2',
  'EVENING_1',
  'EVENING_2'
);

ALTER TABLE "availability_schedules"
  ALTER COLUMN "shift" TYPE "ShiftType_new"
  USING (
    CASE "shift"::text
      WHEN 'MORNING' THEN 'MORNING_1'
      WHEN 'AFTERNOON' THEN 'AFTERNOON_1'
      WHEN 'EVENING' THEN 'EVENING_1'
      ELSE "shift"::text
    END::"ShiftType_new"
  );

ALTER TABLE "schedule_changes"
  ALTER COLUMN "makeup_shift" TYPE "ShiftType_new"
  USING (
    CASE "makeup_shift"::text
      WHEN 'MORNING' THEN 'MORNING_1'
      WHEN 'AFTERNOON' THEN 'AFTERNOON_1'
      WHEN 'EVENING' THEN 'EVENING_1'
      ELSE "makeup_shift"::text
    END::"ShiftType_new"
  );

ALTER TYPE "ShiftType" RENAME TO "ShiftType_old";
ALTER TYPE "ShiftType_new" RENAME TO "ShiftType";
DROP TYPE "ShiftType_old";

COMMIT;
