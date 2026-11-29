-- CreateEnum
CREATE TYPE "PlacementSource" AS ENUM ('PLATFORM', 'ADMIN', 'STUDENT');

-- CreateEnum
CREATE TYPE "PlacementVerification" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED');

-- AlterTable
ALTER TABLE "placements" ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "review_note" TEXT,
ADD COLUMN     "source" "PlacementSource" NOT NULL DEFAULT 'ADMIN',
ADD COLUMN     "verification" "PlacementVerification" NOT NULL DEFAULT 'VERIFIED',
ADD COLUMN     "verified_at" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "placement_letters" (
    "placement_id" INTEGER NOT NULL,
    "data" BYTEA NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "uploaded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "placement_letters_pkey" PRIMARY KEY ("placement_id")
);

-- AddForeignKey
ALTER TABLE "placement_letters" ADD CONSTRAINT "placement_letters_placement_id_fkey" FOREIGN KEY ("placement_id") REFERENCES "placements"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Placements created from an accepted application came through the platform.
UPDATE "placements" SET "source" = 'PLATFORM' WHERE "application_id" IS NOT NULL;
