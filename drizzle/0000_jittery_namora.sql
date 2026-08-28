CREATE SCHEMA "rules";
--> statement-breakpoint
CREATE SCHEMA "league";
--> statement-breakpoint
CREATE TABLE "session" (
	"uid" varchar(64) PRIMARY KEY NOT NULL,
	"expire" timestamp with time zone NOT NULL,
	"user" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user" (
	"uid" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" varchar(256) NOT NULL,
	"username" varchar(60) NOT NULL,
	"passphrase" varchar NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "rules"."keyword" (
	"uid" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" varchar(60) NOT NULL,
	CONSTRAINT "keyword_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "rules"."player" (
	"uid" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" varchar(60) NOT NULL,
	"roster" uuid NOT NULL,
	"quantity" integer NOT NULL,
	"cost" integer NOT NULL,
	"move" smallint NOT NULL,
	"strength" smallint NOT NULL,
	"agility" smallint NOT NULL,
	"passing" smallint NOT NULL,
	"armour" smallint NOT NULL,
	"primary" varchar(60),
	"secondary" varchar(60),
	CONSTRAINT "player_roster_code" UNIQUE("roster","code"),
	CONSTRAINT "max_quantity" CHECK ("rules"."player"."quantity" <= 16),
	CONSTRAINT "min_move" CHECK ("rules"."player"."move" >= 1),
	CONSTRAINT "max_move" CHECK ("rules"."player"."move" <= 9),
	CONSTRAINT "min_strength" CHECK ("rules"."player"."strength" >= 1),
	CONSTRAINT "max_strength" CHECK ("rules"."player"."strength" <= 8),
	CONSTRAINT "min_agility" CHECK ("rules"."player"."agility" >= 1),
	CONSTRAINT "max_agility" CHECK ("rules"."player"."agility" <= 6),
	CONSTRAINT "min_passing" CHECK ("rules"."player"."passing" >= 0),
	CONSTRAINT "max_passing" CHECK ("rules"."player"."passing" <= 6),
	CONSTRAINT "min_armour" CHECK ("rules"."player"."armour" >= 3),
	CONSTRAINT "max_armour" CHECK ("rules"."player"."armour" <= 11)
);
--> statement-breakpoint
CREATE TABLE "rules"."playerToKeyword" (
	"player" uuid NOT NULL,
	"keyword" uuid NOT NULL,
	CONSTRAINT "playerToKeyword_player_keyword_pk" PRIMARY KEY("player","keyword")
);
--> statement-breakpoint
CREATE TABLE "rules"."playerToSkill" (
	"player" uuid NOT NULL,
	"skill" uuid NOT NULL,
	"threshold" smallint,
	"keyword" uuid,
	CONSTRAINT "playerToSkill_player_skill_pk" PRIMARY KEY("player","skill"),
	CONSTRAINT "player_skill_threshold_in_range" CHECK ("rules"."playerToSkill"."threshold" IS NULL OR ("rules"."playerToSkill"."threshold" >= 1 AND "rules"."playerToSkill"."threshold" <= 6))
);
--> statement-breakpoint
CREATE TABLE "rules"."roster" (
	"uid" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" varchar(60) NOT NULL,
	"reroll_cost" integer NOT NULL,
	"apothecary" boolean DEFAULT false NOT NULL,
	CONSTRAINT "roster_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "rules"."skill" (
	"uid" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" varchar(60) NOT NULL,
	"type" varchar NOT NULL,
	"parameter" varchar,
	"mandatory" boolean DEFAULT false NOT NULL,
	CONSTRAINT "skill_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "league"."approval" (
	"uid" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"league" uuid NOT NULL,
	"type" varchar NOT NULL,
	"title" varchar(160) NOT NULL,
	"summary" varchar(400),
	"payload" jsonb,
	"submitted_by" uuid NOT NULL,
	"status" varchar DEFAULT 'pending' NOT NULL,
	"resolved_by" uuid,
	"resolved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "league"."audit_entry" (
	"uid" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"league" uuid NOT NULL,
	"actor" uuid,
	"message" varchar(256) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "league"."division" (
	"uid" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"league" uuid NOT NULL,
	"name" varchar(60) NOT NULL,
	"position" smallint DEFAULT 0 NOT NULL,
	CONSTRAINT "division_league_name" UNIQUE("league","name")
);
--> statement-breakpoint
CREATE TABLE "league"."league_member" (
	"uid" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"league" uuid NOT NULL,
	"user" uuid NOT NULL,
	"role" varchar DEFAULT 'coach' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "league_member_unique" UNIQUE("league","user")
);
--> statement-breakpoint
CREATE TABLE "league"."league" (
	"uid" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(120) NOT NULL,
	"owner" uuid NOT NULL,
	"visibility" varchar DEFAULT 'public' NOT NULL,
	"opponent_rosters_visible" boolean DEFAULT true NOT NULL,
	"join_mode" varchar DEFAULT 'invite' NOT NULL,
	"tv_cap" integer DEFAULT 1600000 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "league_tv_cap_positive" CHECK ("league"."league"."tv_cap" > 0)
);
--> statement-breakpoint
CREATE TABLE "league"."match_lineup" (
	"uid" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"match" uuid NOT NULL,
	"team" uuid NOT NULL,
	"team_player" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "match_lineup_unique" UNIQUE("match","team_player")
);
--> statement-breakpoint
CREATE TABLE "league"."match_performance" (
	"uid" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"match" uuid NOT NULL,
	"team_player" uuid NOT NULL,
	"completions" smallint DEFAULT 0 NOT NULL,
	"deflections" smallint DEFAULT 0 NOT NULL,
	"interceptions" smallint DEFAULT 0 NOT NULL,
	"casualties" smallint DEFAULT 0 NOT NULL,
	"touchdowns" smallint DEFAULT 0 NOT NULL,
	"mvp" boolean DEFAULT false NOT NULL,
	"spp_earned" smallint DEFAULT 0 NOT NULL,
	CONSTRAINT "match_performance_unique" UNIQUE("match","team_player")
);
--> statement-breakpoint
CREATE TABLE "league"."match" (
	"uid" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"league" uuid NOT NULL,
	"season" uuid,
	"round" smallint,
	"kind" varchar DEFAULT 'league' NOT NULL,
	"home_team" uuid NOT NULL,
	"away_team" uuid NOT NULL,
	"home_score" smallint DEFAULT 0 NOT NULL,
	"away_score" smallint DEFAULT 0 NOT NULL,
	"home_casualties" smallint DEFAULT 0 NOT NULL,
	"away_casualties" smallint DEFAULT 0 NOT NULL,
	"home_fans" smallint DEFAULT 0 NOT NULL,
	"away_fans" smallint DEFAULT 0 NOT NULL,
	"home_winnings" integer DEFAULT 0 NOT NULL,
	"away_winnings" integer DEFAULT 0 NOT NULL,
	"status" varchar DEFAULT 'scheduled' NOT NULL,
	"home_confirmed" boolean DEFAULT false NOT NULL,
	"away_confirmed" boolean DEFAULT false NOT NULL,
	"kickoff_at" timestamp with time zone,
	"played_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "match_distinct_teams" CHECK ("league"."match"."home_team" <> "league"."match"."away_team"),
	CONSTRAINT "match_scores_positive" CHECK ("league"."match"."home_score" >= 0 AND "league"."match"."away_score" >= 0)
);
--> statement-breakpoint
CREATE TABLE "league"."season" (
	"uid" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"league" uuid NOT NULL,
	"name" varchar(60) NOT NULL,
	"number" smallint DEFAULT 1 NOT NULL,
	"rounds" smallint DEFAULT 9 NOT NULL,
	"current_round" smallint DEFAULT 1 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "season_league_number" UNIQUE("league","number"),
	CONSTRAINT "season_number_positive" CHECK ("league"."season"."number" >= 1),
	CONSTRAINT "season_rounds_positive" CHECK ("league"."season"."rounds" >= 1),
	CONSTRAINT "season_current_round_in_range" CHECK ("league"."season"."current_round" >= 1 AND "league"."season"."current_round" <= "league"."season"."rounds" + 1)
);
--> statement-breakpoint
CREATE TABLE "league"."team_player_skill" (
	"uid" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"team_player" uuid NOT NULL,
	"skill" uuid NOT NULL,
	"threshold" smallint,
	"keyword" uuid,
	"source" varchar DEFAULT 'roster' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "team_player_skill_unique" UNIQUE("team_player","skill"),
	CONSTRAINT "team_player_skill_threshold_in_range" CHECK ("league"."team_player_skill"."threshold" IS NULL OR ("league"."team_player_skill"."threshold" >= 1 AND "league"."team_player_skill"."threshold" <= 6))
);
--> statement-breakpoint
CREATE TABLE "league"."team_player" (
	"uid" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"team" uuid NOT NULL,
	"position" uuid NOT NULL,
	"name" varchar(60) NOT NULL,
	"number" smallint NOT NULL,
	"spp" integer DEFAULT 0 NOT NULL,
	"spp_total" integer DEFAULT 0 NOT NULL,
	"advancements" smallint DEFAULT 0 NOT NULL,
	"ma_bonus" smallint DEFAULT 0 NOT NULL,
	"st_bonus" smallint DEFAULT 0 NOT NULL,
	"ag_bonus" smallint DEFAULT 0 NOT NULL,
	"pa_bonus" smallint DEFAULT 0 NOT NULL,
	"av_bonus" smallint DEFAULT 0 NOT NULL,
	"missing_next_game" boolean DEFAULT false NOT NULL,
	"niggling" smallint DEFAULT 0 NOT NULL,
	"dead" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "team_player_number_unique" UNIQUE("team","number"),
	CONSTRAINT "team_player_number_in_range" CHECK ("league"."team_player"."number" >= 1 AND "league"."team_player"."number" <= 16),
	CONSTRAINT "team_player_spp_positive" CHECK ("league"."team_player"."spp" >= 0 AND "league"."team_player"."spp_total" >= 0),
	CONSTRAINT "team_player_advancements_in_range" CHECK ("league"."team_player"."advancements" >= 0 AND "league"."team_player"."advancements" <= 6)
);
--> statement-breakpoint
CREATE TABLE "league"."team" (
	"uid" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(120) NOT NULL,
	"coach_name" varchar(60) NOT NULL,
	"owner" uuid NOT NULL,
	"league" uuid NOT NULL,
	"division" uuid,
	"roster" uuid NOT NULL,
	"treasury" integer DEFAULT 0 NOT NULL,
	"rerolls" smallint DEFAULT 0 NOT NULL,
	"apothecary" boolean DEFAULT false NOT NULL,
	"assistant_coaches" smallint DEFAULT 0 NOT NULL,
	"cheerleaders" smallint DEFAULT 0 NOT NULL,
	"dedicated_fans" smallint DEFAULT 1 NOT NULL,
	"status" varchar DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "team_league_name" UNIQUE("league","name"),
	CONSTRAINT "team_treasury_positive" CHECK ("league"."team"."treasury" >= 0),
	CONSTRAINT "team_rerolls_positive" CHECK ("league"."team"."rerolls" >= 0),
	CONSTRAINT "team_staff_positive" CHECK ("league"."team"."assistant_coaches" >= 0 AND "league"."team"."cheerleaders" >= 0),
	CONSTRAINT "team_fans_in_range" CHECK ("league"."team"."dedicated_fans" >= 1 AND "league"."team"."dedicated_fans" <= 7)
);
--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_user_uid_fk" FOREIGN KEY ("user") REFERENCES "public"."user"("uid") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rules"."player" ADD CONSTRAINT "player_roster_roster_uid_fk" FOREIGN KEY ("roster") REFERENCES "rules"."roster"("uid") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rules"."playerToKeyword" ADD CONSTRAINT "playerToKeyword_player_player_uid_fk" FOREIGN KEY ("player") REFERENCES "rules"."player"("uid") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rules"."playerToKeyword" ADD CONSTRAINT "playerToKeyword_keyword_keyword_uid_fk" FOREIGN KEY ("keyword") REFERENCES "rules"."keyword"("uid") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rules"."playerToSkill" ADD CONSTRAINT "playerToSkill_player_player_uid_fk" FOREIGN KEY ("player") REFERENCES "rules"."player"("uid") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rules"."playerToSkill" ADD CONSTRAINT "playerToSkill_skill_skill_uid_fk" FOREIGN KEY ("skill") REFERENCES "rules"."skill"("uid") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rules"."playerToSkill" ADD CONSTRAINT "playerToSkill_keyword_keyword_uid_fk" FOREIGN KEY ("keyword") REFERENCES "rules"."keyword"("uid") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "league"."approval" ADD CONSTRAINT "approval_league_league_uid_fk" FOREIGN KEY ("league") REFERENCES "league"."league"("uid") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "league"."approval" ADD CONSTRAINT "approval_submitted_by_user_uid_fk" FOREIGN KEY ("submitted_by") REFERENCES "public"."user"("uid") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "league"."approval" ADD CONSTRAINT "approval_resolved_by_user_uid_fk" FOREIGN KEY ("resolved_by") REFERENCES "public"."user"("uid") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "league"."audit_entry" ADD CONSTRAINT "audit_entry_league_league_uid_fk" FOREIGN KEY ("league") REFERENCES "league"."league"("uid") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "league"."audit_entry" ADD CONSTRAINT "audit_entry_actor_user_uid_fk" FOREIGN KEY ("actor") REFERENCES "public"."user"("uid") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "league"."division" ADD CONSTRAINT "division_league_league_uid_fk" FOREIGN KEY ("league") REFERENCES "league"."league"("uid") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "league"."league_member" ADD CONSTRAINT "league_member_league_league_uid_fk" FOREIGN KEY ("league") REFERENCES "league"."league"("uid") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "league"."league_member" ADD CONSTRAINT "league_member_user_user_uid_fk" FOREIGN KEY ("user") REFERENCES "public"."user"("uid") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "league"."league" ADD CONSTRAINT "league_owner_user_uid_fk" FOREIGN KEY ("owner") REFERENCES "public"."user"("uid") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "league"."match_lineup" ADD CONSTRAINT "match_lineup_match_match_uid_fk" FOREIGN KEY ("match") REFERENCES "league"."match"("uid") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "league"."match_lineup" ADD CONSTRAINT "match_lineup_team_team_uid_fk" FOREIGN KEY ("team") REFERENCES "league"."team"("uid") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "league"."match_lineup" ADD CONSTRAINT "match_lineup_team_player_team_player_uid_fk" FOREIGN KEY ("team_player") REFERENCES "league"."team_player"("uid") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "league"."match_performance" ADD CONSTRAINT "match_performance_match_match_uid_fk" FOREIGN KEY ("match") REFERENCES "league"."match"("uid") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "league"."match_performance" ADD CONSTRAINT "match_performance_team_player_team_player_uid_fk" FOREIGN KEY ("team_player") REFERENCES "league"."team_player"("uid") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "league"."match" ADD CONSTRAINT "match_league_league_uid_fk" FOREIGN KEY ("league") REFERENCES "league"."league"("uid") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "league"."match" ADD CONSTRAINT "match_season_season_uid_fk" FOREIGN KEY ("season") REFERENCES "league"."season"("uid") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "league"."match" ADD CONSTRAINT "match_home_team_team_uid_fk" FOREIGN KEY ("home_team") REFERENCES "league"."team"("uid") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "league"."match" ADD CONSTRAINT "match_away_team_team_uid_fk" FOREIGN KEY ("away_team") REFERENCES "league"."team"("uid") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "league"."season" ADD CONSTRAINT "season_league_league_uid_fk" FOREIGN KEY ("league") REFERENCES "league"."league"("uid") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "league"."team_player_skill" ADD CONSTRAINT "team_player_skill_team_player_team_player_uid_fk" FOREIGN KEY ("team_player") REFERENCES "league"."team_player"("uid") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "league"."team_player_skill" ADD CONSTRAINT "team_player_skill_skill_skill_uid_fk" FOREIGN KEY ("skill") REFERENCES "rules"."skill"("uid") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "league"."team_player_skill" ADD CONSTRAINT "team_player_skill_keyword_keyword_uid_fk" FOREIGN KEY ("keyword") REFERENCES "rules"."keyword"("uid") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "league"."team_player" ADD CONSTRAINT "team_player_team_team_uid_fk" FOREIGN KEY ("team") REFERENCES "league"."team"("uid") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "league"."team_player" ADD CONSTRAINT "team_player_position_player_uid_fk" FOREIGN KEY ("position") REFERENCES "rules"."player"("uid") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "league"."team" ADD CONSTRAINT "team_owner_user_uid_fk" FOREIGN KEY ("owner") REFERENCES "public"."user"("uid") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "league"."team" ADD CONSTRAINT "team_league_league_uid_fk" FOREIGN KEY ("league") REFERENCES "league"."league"("uid") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "league"."team" ADD CONSTRAINT "team_division_division_uid_fk" FOREIGN KEY ("division") REFERENCES "league"."division"("uid") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "league"."team" ADD CONSTRAINT "team_roster_roster_uid_fk" FOREIGN KEY ("roster") REFERENCES "rules"."roster"("uid") ON DELETE no action ON UPDATE no action;