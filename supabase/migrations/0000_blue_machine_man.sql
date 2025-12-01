CREATE TABLE "employee" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "station" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"area" text NOT NULL,
	"address" text NOT NULL,
	"latitude" integer NOT NULL,
	"longitude" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "task" (
	"id" serial PRIMARY KEY NOT NULL,
	"assignee" integer NOT NULL,
	"from" integer NOT NULL,
	"to" integer NOT NULL,
	"finished" boolean DEFAULT false NOT NULL,
	"update_at" timestamp NOT NULL
);
--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_assignee_employee_id_fk" FOREIGN KEY ("assignee") REFERENCES "public"."employee"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_from_station_id_fk" FOREIGN KEY ("from") REFERENCES "public"."station"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_to_station_id_fk" FOREIGN KEY ("to") REFERENCES "public"."station"("id") ON DELETE no action ON UPDATE no action;