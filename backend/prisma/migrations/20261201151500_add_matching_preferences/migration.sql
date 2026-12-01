-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE');

-- CreateEnum
CREATE TYPE "PreferredGender" AS ENUM ('MEN', 'WOMEN', 'EVERYONE');

-- CreateEnum
CREATE TYPE "MatchmakingRequestStatus" AS ENUM ('PENDING', 'MATCHED', 'CANCELLED');

-- AlterTable
ALTER TABLE "Match" ADD COLUMN "compatibilityScore" INTEGER,
ADD COLUMN "matchReasons" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "sharedInterests" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateTable
CREATE TABLE "MatchingPreference" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "age" INTEGER NOT NULL,
    "gender" "Gender" NOT NULL,
    "preferredGender" "PreferredGender" NOT NULL,
    "minAge" INTEGER NOT NULL DEFAULT 18,
    "maxAge" INTEGER NOT NULL DEFAULT 100,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "MatchingPreference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MatchmakingRequest" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "status" "MatchmakingRequestStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "MatchmakingRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MatchingPreference_userId_key" ON "MatchingPreference"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "MatchmakingRequest_userId_key" ON "MatchmakingRequest"("userId");

-- CreateIndex
CREATE INDEX "MatchmakingRequest_status_createdAt_idx" ON "MatchmakingRequest"("status", "createdAt");

-- AddForeignKey
ALTER TABLE "MatchingPreference" ADD CONSTRAINT "MatchingPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchmakingRequest" ADD CONSTRAINT "MatchmakingRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;