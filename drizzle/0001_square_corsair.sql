CREATE INDEX "approval_league_status_idx" ON "league"."approval" USING btree ("league","status");--> statement-breakpoint
CREATE INDEX "audit_entry_league_idx" ON "league"."audit_entry" USING btree ("league");--> statement-breakpoint
CREATE INDEX "match_league_status_idx" ON "league"."match" USING btree ("league","status");--> statement-breakpoint
CREATE INDEX "team_owner_idx" ON "league"."team" USING btree ("owner");