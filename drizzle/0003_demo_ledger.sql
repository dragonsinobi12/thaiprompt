CREATE TABLE "demo_ledger" (
	"post_id" text NOT NULL,
	"day" date NOT NULL,
	"copies" integer DEFAULT 0 NOT NULL,
	"views" integer DEFAULT 0 NOT NULL,
	"bookmarks" integer DEFAULT 0 NOT NULL,
	"ratings" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "demo_ledger_post_id_day_pk" PRIMARY KEY("post_id","day")
);
