ALTER TABLE "post_timeline_events" ALTER COLUMN "type" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "public"."event_type";--> statement-breakpoint
CREATE TYPE "public"."event_type" AS ENUM('created', 'status_changed', 'updated', 'published', 'failed', 'deleted', 'ai_generated', 'ai_edited', 'sync_started', 'sync_completed', 'sync_failed');--> statement-breakpoint
ALTER TABLE "post_timeline_events" ALTER COLUMN "type" SET DATA TYPE "public"."event_type" USING "type"::"public"."event_type";--> statement-breakpoint
ALTER TABLE "workspace_members" ALTER COLUMN "role" SET DEFAULT 'member';