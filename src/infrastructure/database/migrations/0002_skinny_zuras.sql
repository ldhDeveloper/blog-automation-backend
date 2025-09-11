CREATE TYPE "public"."status" AS ENUM('active', 'inactive', 'error', 'connecting');--> statement-breakpoint
ALTER TABLE "channels" ADD COLUMN "status" "status" DEFAULT 'active' NOT NULL;--> statement-breakpoint
ALTER TABLE "channels" ADD COLUMN "last_connected_at" timestamp;--> statement-breakpoint
ALTER TABLE "channels" ADD COLUMN "last_error" text;