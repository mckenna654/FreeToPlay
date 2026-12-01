-- WoW Forever edition. Only adds optional columns, so existing sessions and RSVPs are untouched.
ALTER TABLE "GameSession" ADD COLUMN "activityType" TEXT;
ALTER TABLE "GameSession" ADD COLUMN "activityId" TEXT;
ALTER TABLE "GameSession" ADD COLUMN "faction" TEXT;
ALTER TABLE "GameSession" ADD COLUMN "ruleset" TEXT;
ALTER TABLE "GameSession" ADD COLUMN "tankLimit" INTEGER;
ALTER TABLE "GameSession" ADD COLUMN "healerLimit" INTEGER;
ALTER TABLE "GameSession" ADD COLUMN "dpsLimit" INTEGER;
ALTER TABLE "RSVP" ADD COLUMN "role" TEXT;
