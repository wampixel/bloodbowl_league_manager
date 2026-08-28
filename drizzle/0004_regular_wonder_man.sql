CREATE TABLE "league"."league_invite" (
	"uid" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"league" uuid NOT NULL,
	"token" varchar(64) NOT NULL,
	"role" varchar DEFAULT 'coach' NOT NULL,
	"created_by" uuid NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "league_invite_token_unique" UNIQUE("token")
);
--> statement-breakpoint
ALTER TABLE "league"."league_invite" ADD CONSTRAINT "league_invite_league_league_uid_fk" FOREIGN KEY ("league") REFERENCES "league"."league"("uid") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "league"."league_invite" ADD CONSTRAINT "league_invite_created_by_user_uid_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("uid") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "league_invite_league_idx" ON "league"."league_invite" USING btree ("league");