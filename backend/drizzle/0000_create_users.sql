CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"serial_number" text NOT NULL,
	"name" text NOT NULL,
	"surname" text NOT NULL,
	"balance_cents" integer DEFAULT 0 NOT NULL,
	"profile_photo_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_serial_number_unique" UNIQUE("serial_number"),
	CONSTRAINT "balance_cents_non_negative" CHECK ("users"."balance_cents" >= 0)
);
