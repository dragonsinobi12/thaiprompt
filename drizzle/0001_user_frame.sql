ALTER TABLE "users" ADD COLUMN "frame" text;--> statement-breakpoint
UPDATE "users" SET "frame" = 'frame-sprout' WHERE "id" IN (SELECT "user_id" FROM "reward_claims" WHERE "reward_id" = 'frame-sprout' AND "status" IN ('approved', 'fulfilled'));
