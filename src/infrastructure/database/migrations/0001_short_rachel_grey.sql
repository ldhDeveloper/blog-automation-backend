CREATE TYPE "public"."channel_platform" AS ENUM('wordpress', 'medium', 'hashnode', 'dev_to');--> statement-breakpoint
CREATE TYPE "public"."channel_status" AS ENUM('active', 'inactive', 'error', 'pending');--> statement-breakpoint
ALTER TABLE "channels" ADD COLUMN "credentials" jsonb;