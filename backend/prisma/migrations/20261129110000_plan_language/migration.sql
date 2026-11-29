-- CreateEnum
CREATE TYPE "PlanLanguage" AS ENUM ('ar', 'en');

-- AlterTable
ALTER TABLE "training_plans" ADD COLUMN     "language" "PlanLanguage" NOT NULL DEFAULT 'ar';
