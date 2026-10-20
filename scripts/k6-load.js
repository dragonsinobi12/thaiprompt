// Load test บน Vercel ด้วย k6 (https://k6.io) — ติดตั้ง k6 แล้วรัน:
//   k6 run -e BASE=https://your-app.vercel.app scripts/k6-load.js
// จำลองผู้ใช้ 0→50 คนใน 1 นาที เปิดหน้าแรก/ฟีด/ค้นหา/รายละเอียด และตรวจว่า 95% ตอบภายใน 1 วินาที
import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  stages: [
    { duration: "30s", target: 20 },
    { duration: "1m", target: 50 },
    { duration: "30s", target: 0 },
  ],
  thresholds: { http_req_duration: ["p(95)<1000"], http_req_failed: ["rate<0.01"] },
};

const BASE = __ENV.BASE || "http://localhost:3000";
const IDS = ["p1", "p2", "p6", "p7", "p10"];

export default function () {
  check(http.get(`${BASE}/`), { "home 200": (r) => r.status === 200 });
  check(http.get(`${BASE}/api/posts?tab=all&sort=popular&limit=12`), { "feed 200": (r) => r.status === 200 });
  check(http.get(`${BASE}/api/posts?tab=all&q=${encodeURIComponent("สรุป")}`), { "search 200": (r) => r.status === 200 });
  check(http.get(`${BASE}/post/${IDS[Math.floor(Math.random() * IDS.length)]}`), { "detail 200": (r) => r.status === 200 });
  check(http.get(`${BASE}/trending`), { "trending 200": (r) => r.status === 200 });
  sleep(1);
}
