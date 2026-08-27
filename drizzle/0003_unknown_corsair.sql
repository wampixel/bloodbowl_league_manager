ALTER TABLE "league"."match_performance" ADD COLUMN "casualty" varchar;--> statement-breakpoint
ALTER TABLE "league"."match_performance" ADD COLUMN "lasting_injury" varchar;--> statement-breakpoint
ALTER TABLE "league"."match" ADD COLUMN "home_fans_roll" smallint;--> statement-breakpoint
ALTER TABLE "league"."match" ADD COLUMN "away_fans_roll" smallint;--> statement-breakpoint
ALTER TABLE "league"."match" ADD COLUMN "home_no_stalling" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "league"."match" ADD COLUMN "away_no_stalling" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "league"."match_performance" ADD CONSTRAINT "match_performance_lasting_injury_needs_casualty" CHECK ("league"."match_performance"."lasting_injury" IS NULL OR "league"."match_performance"."casualty" = 'lasting_injury');--> statement-breakpoint
ALTER TABLE "league"."match" ADD CONSTRAINT "match_fans_rolls_are_dice" CHECK (("league"."match"."home_fans_roll" IS NULL OR ("league"."match"."home_fans_roll" >= 1 AND "league"."match"."home_fans_roll" <= 6))
                AND ("league"."match"."away_fans_roll" IS NULL OR ("league"."match"."away_fans_roll" >= 1 AND "league"."match"."away_fans_roll" <= 6)));