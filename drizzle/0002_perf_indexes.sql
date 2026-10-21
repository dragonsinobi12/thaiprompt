-- ดัชนีเพื่อประสิทธิภาพ: ค้นหาข้อความ (trigram) + เรียงฟีด ยอดนิยม/ล่าสุด/คะแนนสูง
CREATE EXTENSION IF NOT EXISTS pg_trgm;--> statement-breakpoint
CREATE INDEX "posts_search_trgm" ON "posts" USING gin (("title" || ' ' || "body" || ' ' || "category" || ' ' || "ai_tag") gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "posts_popular_idx" ON "posts" USING btree ("copy_count" DESC NULLS FIRST,"rating_count" DESC NULLS FIRST,"id" DESC NULLS FIRST) WHERE "posts"."status" = 'published';--> statement-breakpoint
CREATE INDEX "posts_new_idx" ON "posts" USING btree (coalesce("published_at", "created_at") desc,"id" DESC NULLS FIRST) WHERE "posts"."status" = 'published';--> statement-breakpoint
CREATE INDEX "posts_rating_idx" ON "posts" USING btree ((("rating_sum" + 10.5) / ("rating_count" + 3.0)) desc,"rating_count" DESC NULLS FIRST,"id" DESC NULLS FIRST) WHERE "posts"."status" = 'published';