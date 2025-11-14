CREATE TABLE "chat_messages" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"role" text NOT NULL,
	"content" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "counties" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"swagit_base_url" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "meeting_types" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"county_id" varchar NOT NULL,
	"name" text NOT NULL,
	"swagit_view_id" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "meetings" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"meeting_type_id" varchar NOT NULL,
	"title" text NOT NULL,
	"date" timestamp NOT NULL,
	"swagit_video_id" text NOT NULL,
	"transcript_url" text NOT NULL,
	"transcript" text,
	"summary" text,
	"motions" jsonb,
	"disagreements" jsonb,
	"citizen_complaints" jsonb,
	"keywords" jsonb,
	"processed_at" timestamp
);
