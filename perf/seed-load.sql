-- ข้อมูลจำลองสำหรับทดสอบโหลดในเครื่อง (2,000 ผู้ใช้ · 5,000 โพสต์ · 30,000 คะแนน · 15,000 คอมเมนต์ · สถิติ 14 วัน)
-- ⚠️ ห้ามรันกับฐานข้อมูลจริง (Neon production) — ใช้กับฐานข้อมูลทดสอบเท่านั้น
-- วิธีใช้: psql "$DATABASE_URL" -f perf/seed-load.sql   (รัน npm run db:migrate ก่อน)
insert into users (account_key, provider, name, handle, xp, terms_version, terms_accepted_at)
select 'load-'||g, 'google', 'ผู้ใช้ทดสอบ '||g, 'load'||g, (random()*3000)::int, null, null from generate_series(1,2000) g
on conflict do nothing;
with a as (select id, row_number() over () rn from users where handle like 'load%')
insert into posts (id, author_id, type, title, body, category, ai_tag, professions, status, copy_count, view_count, rating_sum, rating_count, bookmark_count, created_at, published_at)
select 'l'||g, (select id from a where rn = 1 + (g % 2000)),
  (array['prompt','prompt','prompt','ai','extension'])[1+(g%5)],
  'Prompt ทดสอบโหลด หัวข้อที่ '||g||' สำหรับงานเอกสารและการตลาด',
  repeat('คุณคือผู้ช่วยมืออาชีพ ช่วยเขียนเนื้อหาตามบริบท [หัวข้อ] ให้กระชับ ชัดเจน และเหมาะกับกลุ่มเป้าหมาย ', 6+(g%10)),
  (array['งาน/เอกสาร','การตลาด','เขียนโค้ด','รูปภาพ','การเรียน','แปลภาษา','วิดีโอ/คอนเทนต์','ธุรกิจ'])[1+(g%8)],
  (array['ChatGPT','Claude','Gemini','Copilot','Midjourney'])[1+(g%5)],
  array[(array['student','teacher','office','marketer','seller','developer','designer','creator'])[1+(g%8)]],
  case when g%50=0 then 'pending' else 'published' end,
  (random()*500)::int, (random()*5000)::int, 0, 0, (random()*80)::int,
  now() - (g||' minutes')::interval*7, now() - (g||' minutes')::interval*7
from generate_series(1,5000) g on conflict do nothing;
insert into ratings (user_id, post_id, stars)
select u.id, 'l'||(1+(abs(hashtext(u.id::text||k))%5000)), 1+(k%5)
from (select id from users where handle like 'load%') u, generate_series(1,15) k on conflict do nothing;
update posts p set rating_sum = s.sm, rating_count = s.c from (select post_id, sum(stars) sm, count(*) c from ratings group by post_id) s where s.post_id = p.id;
insert into bookmarks (user_id, post_id)
select u.id, 'l'||(1+(abs(hashtext(u.id::text||'b'||k))%5000)) from (select id from users where handle like 'load%') u, generate_series(1,8) k on conflict do nothing;
insert into comments (post_id, user_id, body)
select 'l'||(1+(g%5000)), (select id from users where handle='load'||(1+(g%2000))), 'ความคิดเห็นทดสอบ '||g from generate_series(1,15000) g;
update posts p set comment_count = s.c from (select post_id, count(*) c from comments group by post_id) s where s.post_id=p.id;
insert into post_daily_stats (post_id, day, copies, views, bookmarks, ratings)
select p.id, ((now() at time zone 'Asia/Bangkok')::date - d), (random()*20)::int, (random()*200)::int, (random()*5)::int, (random()*5)::int
from posts p, generate_series(0,13) d on conflict do nothing;
analyze;
