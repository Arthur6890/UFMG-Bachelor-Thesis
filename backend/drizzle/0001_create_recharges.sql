CREATE TYPE "public"."recharge_result" AS ENUM('success', 'invalid_amount', 'above_limit', 'user_not_found');--> statement-breakpoint
CREATE TABLE "recharges" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"serial_number" text NOT NULL,
	"amount_cents" integer,
	"result" "recharge_result" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
