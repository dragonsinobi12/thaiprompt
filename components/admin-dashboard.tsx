"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Activity, AlertTriangle, Ban, BookOpen, Bug, Check, ClipboardList, Flag, FlaskConical, Gift, KeyRound, Loader2, MessageSquare, RefreshCw, ShieldCheck, Trash2, X } from "lucide-react";
import type { PostView } from "@/lib/data";
import type { ModerationResult } from "@/lib/db/schema";
import { apiFetch } from "@/lib/client/api";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { PostCover } from "@/components/post-cover";
import { TYPE_META } from "@/components/type-meta";

interface Queue {
  overview: { users: number; posts: Record<string, number>; openReports: number; pendingComments: number; pendingClaims: number; openErrors: number; alertsEnabled: boolean; cronEnabled: boolean; openaiEnabled: boolean; blobEnabled: boolean };
  pending: PostView[];
  reports: { id: string; reason: string; detail: string | null; createdAt: string; postId: string | null; postTitle: string | null; postStatus: string | null; reporter: string | null }[];
  comments: { id: string; body: string; postId: string; moderation: ModerationResult | null; createdAt: string; author: string | null }[];
  claims: { id: string; status: string; contact: string | null; createdAt: string; reward: string; kind: string; user: string; userName: string }[];
}
type Log = { id: string; postId: string | null; actor: string; action: string; createdAt: string };

const ACTION_TH: Record<string, string> = {
  auto_allow: "ผ่านการคัดกรองอัตโนมัติ (กฎ + AI) → เผยแพร่",
  auto_review: "คัดกรองอัตโนมัติพบประเด็น → ส่งเข้าคิวรอตรวจ",
  auto_block: "คัดกรองอัตโนมัติ → ไม่เผยแพร่",
  admin_approve: "ผู้ดูแลอนุมัติ",
  admin_reject: "ผู้ดูแลไม่อนุมัติ",
  admin_remove: "ผู้ดูแลนำออก",
  edit_allow: "แก้ไขโพสต์ ผ่านการคัดกรอง → เผยแพร่",
  edit_review: "แก้ไขโพสต์ พบประเด็น → ส่งเข้าคิวรอตรวจ",
  removed_by_author: "เจ้าของลบโพสต์",
  removed_by_admin: "ผู้ดูแลลบโพสต์",
  user_banned: "ผู้ดูแลระงับผู้ใช้",
  user_active: "ผู้ดูแลคืนสิทธิ์ผู้ใช้",
  comment_approve: "ผู้ดูแลอนุมัติความคิดเห็น",
  comment_hide: "ผู้ดูแลซ่อนความคิดเห็น",
  rescan_to_pending: "ตรวจซ้ำด้วยกฎใหม่ → ส่งกลับเข้าคิว",
  rescan_comment_to_pending: "ตรวจความคิดเห็นซ้ำ → ส่งกลับเข้าคิว",
};
const actorTh = (a: string) => (a === "ai" || a === "system" ? "ระบบคัดกรองอัตโนมัติ" : a.length > 12 ? a.slice(0, 8) + "…" : a);

const REASON_TH: Record<string, string> = { illegal: "อาจผิดกฎหมาย", pii: "ข้อมูลส่วนบุคคล", sexual: "ลามก", harassment: "คุกคาม", spam: "สแปม", copyright: "ลิขสิทธิ์", wrong_category: "ผิดหมวด", other: "อื่น ๆ" };

function Reasons({ m }: { m: ModerationResult | null | undefined }) {
  if (!m) return null;
  return (
    <div className="space-y-1.5">
      {m.reasons.map((r, i) => (
        <p key={i} className={cn("flex gap-1.5 text-[12.5px]", r.severity === "block" ? "text-destructive" : "text-gold")}>
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            <b>{r.source === "ai" ? "AI" : "กฎ"}:</b> {r.label}
            {r.score !== undefined && ` (${Math.round(r.score * 100)}%)`}
            {r.law && <small className="block text-muted-foreground">{r.law}</small>}
            {r.excerpt && <small className="block font-mono text-muted-foreground">“{r.excerpt}”</small>}
          </span>
        </p>
      ))}
      {m.ai && (
        <p className="text-[11.5px] text-muted-foreground">
          {m.ai.model}: {m.ai.topCategories.map((c) => `${c.name} ${Math.round(c.score * 100)}%`).join(" · ")}
        </p>
      )}
      {m.aiError && <p className="text-[11.5px] text-destructive">AI error: {m.aiError}</p>}
    </div>
  );
}

export function AdminDashboard() {
  const [q, setQ] = useState<Queue | null>(null);
  const [logs, setLogs] = useState<Log[]>([]);
  const [tab, setTab] = useState<"posts" | "reports" | "comments" | "claims" | "logs" | "users" | "demo" | "errors">("posts");
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [banHandle, setBanHandle] = useState("");
  const { toast } = useApp();

  const load = useCallback(async () => {
    try {
      const [a, b] = await Promise.all([apiFetch<Queue>("/api/admin/queue"), apiFetch<Log[]>("/api/admin/logs")]);
      setQ(a);
      setLogs(b);
    } catch {}
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const [scanning, setScanning] = useState(false);
  const rescan = async () => {
    setScanning(true);
    try {
      const r = await apiFetch<{ scannedPosts: number; scannedComments: number; flaggedPosts: unknown[]; flaggedComments: number }>("/api/admin/rescan", { body: {} });
      toast(`ตรวจ ${r.scannedPosts} โพสต์ ${r.scannedComments} ความคิดเห็น → ย้ายเข้าคิวรอตรวจ ${r.flaggedPosts.length} โพสต์ ${r.flaggedComments} ความคิดเห็น`);
      await load();
    } catch {}
    setScanning(false);
  };

  const act = async (url: string, body: unknown, msg: string) => {
    try {
      await apiFetch(url, { body });
      toast(msg);
      await load();
    } catch {}
  };

  if (!q) return <div className="grid h-40 place-items-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;

  const o = q.overview;
  const tabs = [
    ["posts", ClipboardList, "โพสต์รอตรวจ", q.pending.length],
    ["reports", Flag, "รายงาน", q.reports.length],
    ["comments", MessageSquare, "ความคิดเห็น", q.comments.length],
    ["claims", Gift, "รางวัล", q.claims.filter((c) => c.status === "pending").length],
    ["users", Ban, "ผู้ใช้", 0],
    ["errors", Bug, "ข้อผิดพลาด", o.openErrors],
    ["logs", BookOpen, "บันทึก", 0],
    ["demo", FlaskConical, "ข้อมูลทดสอบ", 0],
  ] as const;

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[clamp(26px,4vw,36px)] font-bold tracking-tight">หน้าผู้ดูแล</h1>
          <p className="text-[15px] text-muted-foreground">ตรวจโพสต์ที่ระบบคัดกรองส่งมา ดูรายงานจากผู้ใช้ และอนุมัติรางวัล</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={rescan} disabled={scanning} title="ตรวจโพสต์และความคิดเห็นที่เผยแพร่แล้วด้วยกฎล่าสุด รายการที่ไม่ผ่านจะกลับเข้าคิวรอตรวจ">
            {scanning ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />} ตรวจเนื้อหาที่เผยแพร่แล้วซ้ำ
          </Button>
          <Button variant="outline" size="sm" onClick={() => void load()}><RefreshCw className="h-4 w-4" /> รีเฟรช</Button>
        </div>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          [o.users, "สมาชิก"],
          [o.posts.published ?? 0, "โพสต์เผยแพร่"],
          [o.posts.pending ?? 0, "รอตรวจ"],
          [o.openReports, "รายงานเปิดอยู่"],
        ].map(([v, l]) => (
          <div key={l as string} className="glass rounded-2xl px-4 py-3"><b className="block font-display text-2xl">{v}</b><small className="text-xs text-muted-foreground">{l}</small></div>
        ))}
      </div>
      <div className="mb-5 flex flex-wrap gap-2 text-[12.5px]">
        <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold", o.openaiEnabled ? "bg-type-prompt/15 text-type-prompt" : "bg-gold/15 text-gold")}>
          <ShieldCheck className="h-3.5 w-3.5" /> OpenAI Moderation: {o.openaiEnabled ? "เปิดใช้งาน" : "ยังไม่ตั้ง OPENAI_API_KEY (ใช้กฎอย่างเดียว)"}
        </span>
        <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold", o.blobEnabled ? "bg-type-prompt/15 text-type-prompt" : "bg-secondary text-muted-foreground")}>
          ที่เก็บรูป: {o.blobEnabled ? "Vercel Blob" : "ฐานข้อมูล (โหมดทดสอบ)"}
        </span>
        <Link href="/guidelines" className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 font-semibold hover:text-primary"><BookOpen className="h-3.5 w-3.5" /> ดู Knowledge Base</Link>
      </div>

      <div role="tablist" className="no-scrollbar mb-4 flex gap-1 overflow-x-auto border-b border-border">
        {tabs.map(([k, Icon, l, n]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("relative inline-flex shrink-0 items-center gap-1.5 px-3.5 py-2.5 text-sm font-semibold", tab === k ? "text-foreground" : "text-muted-foreground")}>
            <Icon className="h-4 w-4" /> {l}
            {n > 0 && <span className="rounded-full bg-destructive px-1.5 text-[10.5px] text-white">{n}</span>}
            {tab === k && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-primary" />}
          </button>
        ))}
      </div>

      {tab === "posts" && (
        <div className="space-y-4">
          {q.pending.length === 0 && <Empty text="ไม่มีโพสต์รอตรวจ" />}
          {q.pending.map((p) => {
            const meta = TYPE_META[p.type];
            return (
              <article key={p.id} className="glass grid gap-4 rounded-3xl p-4 md:grid-cols-[200px_minmax(0,1fr)]">
                <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-secondary"><PostCover post={p} /></div>
                <div className="min-w-0">
                  <p className={cn("text-[11.5px] font-bold", meta.text)}>{meta.label} · โดย @{p.author.handle} · {new Date(p.createdAt).toLocaleString("th-TH")}</p>
                  <h3 className="mt-0.5 font-semibold"><Link href={`/post/${p.id}`} target="_blank" className="hover:underline">{p.title}</Link></h3>
                  <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap rounded-xl bg-background/60 p-3 font-sans text-[13px]">{p.body}</pre>
                  {p.link && <p className="mt-1 text-xs">ลิงก์: <span className="font-mono">{p.link}</span></p>}
                  <div className="mt-3"><Reasons m={p.moderation} /></div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Button size="sm" onClick={() => act(`/api/admin/posts/${p.id}`, { action: "approve" }, "อนุมัติแล้ว")}><Check className="h-4 w-4" /> อนุมัติ</Button>
                    <input value={reasons[p.id] ?? ""} onChange={(e) => setReasons({ ...reasons, [p.id]: e.target.value })} placeholder="เหตุผลที่ไม่อนุมัติ (แจ้งผู้โพสต์)" className="h-8 min-w-[200px] flex-1 rounded-full border border-border bg-background/60 px-3 text-sm outline-none focus:border-primary" />
                    <Button size="sm" variant="outline" disabled={!reasons[p.id]?.trim()} onClick={() => act(`/api/admin/posts/${p.id}`, { action: "reject", reason: reasons[p.id] }, "ปฏิเสธแล้ว")}><X className="h-4 w-4" /> ไม่อนุมัติ</Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {tab === "reports" && (
        <div className="space-y-3">
          {q.reports.length === 0 && <Empty text="ไม่มีรายงานค้าง" />}
          {q.reports.map((r) => (
            <div key={r.id} className="glass flex flex-wrap items-center gap-3 rounded-2xl p-4">
              <div className="min-w-0 flex-1">
                <p className="text-sm"><b className="text-destructive">{REASON_TH[r.reason] ?? r.reason}</b> · <Link href={`/post/${r.postId}`} target="_blank" className="font-semibold hover:underline">{r.postTitle ?? r.postId}</Link></p>
                {r.detail && <p className="text-[13px] text-muted-foreground">“{r.detail}”</p>}
                <p className="text-xs text-muted-foreground">โดย @{r.reporter} · {new Date(r.createdAt).toLocaleString("th-TH")}</p>
              </div>
              <Button size="sm" variant="outline" onClick={() => act(`/api/admin/reports/${r.id}`, { action: "dismiss" }, "ปิดรายงานแล้ว")}>ไม่พบปัญหา</Button>
              <Button size="sm" onClick={() => act(`/api/admin/reports/${r.id}`, { action: "remove_post", reason: `ถูกรายงาน: ${REASON_TH[r.reason] ?? r.reason}` }, "นำโพสต์ออกแล้ว")}>นำโพสต์ออก</Button>
            </div>
          ))}
        </div>
      )}

      {tab === "comments" && (
        <div className="space-y-3">
          {q.comments.length === 0 && <Empty text="ไม่มีความคิดเห็นรอตรวจ" />}
          {q.comments.map((c) => (
            <div key={c.id} className="glass rounded-2xl p-4">
              <p className="text-xs text-muted-foreground">@{c.author} ใน <Link href={`/post/${c.postId}`} target="_blank" className="hover:underline">โพสต์ {c.postId}</Link></p>
              <p className="my-2 whitespace-pre-wrap text-sm">{c.body}</p>
              <Reasons m={c.moderation} />
              <div className="mt-3 flex gap-2">
                <Button size="sm" onClick={() => act(`/api/admin/comments/${c.id}`, { action: "approve" }, "อนุมัติแล้ว")}>อนุมัติ</Button>
                <Button size="sm" variant="outline" onClick={() => act(`/api/admin/comments/${c.id}`, { action: "hide" }, "ซ่อนแล้ว")}>ซ่อน</Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "claims" && (
        <div className="space-y-3">
          {q.claims.length === 0 && <Empty text="ไม่มีคำขอรางวัล" />}
          {q.claims.map((c) => (
            <div key={c.id} className="glass flex flex-wrap items-center gap-3 rounded-2xl p-4">
              <div className="min-w-0 flex-1 text-sm">
                <b>{c.reward}</b> · {c.userName} (@{c.user}) · <span className="text-muted-foreground">{c.status === "pending" ? "รออนุมัติ" : "อนุมัติแล้ว รอส่งมอบ"}</span>
                {c.contact && <p className="text-xs">ติดต่อ: <span className="font-mono">{c.contact}</span></p>}
              </div>
              {c.status === "pending" && <Button size="sm" onClick={() => act(`/api/admin/claims/${c.id}`, { action: "approve" }, "อนุมัติแล้ว")}>อนุมัติ</Button>}
              {c.status === "pending" && <Button size="sm" variant="outline" onClick={() => act(`/api/admin/claims/${c.id}`, { action: "reject" }, "ปฏิเสธแล้ว")}>ปฏิเสธ</Button>}
              {c.status === "approved" && c.kind === "sponsored" && <Button size="sm" variant="outline" onClick={() => act(`/api/admin/claims/${c.id}`, { action: "fulfil" }, "บันทึกการส่งมอบ และลบช่องทางติดต่อแล้ว")}>ส่งมอบแล้ว</Button>}
            </div>
          ))}
        </div>
      )}

      {tab === "users" && (
        <div className="glass max-w-lg rounded-2xl p-4">
          <p className="mb-2 text-sm font-semibold">ระงับ/คืนสิทธิ์ผู้ใช้ด้วยชื่อผู้ใช้ (handle)</p>
          <div className="flex gap-2">
            <input value={banHandle} onChange={(e) => setBanHandle(e.target.value.replace(/^@/, "").toLowerCase())} placeholder="เช่น uab12cd3" className="h-10 min-w-0 flex-1 rounded-full border border-border bg-background/60 px-4 text-sm outline-none focus:border-primary" />
            <Button variant="outline" disabled={!banHandle} onClick={() => act(`/api/admin/users/${banHandle}`, { status: "banned" }, `ระงับ @${banHandle} แล้ว`)}>ระงับ</Button>
            <Button variant="outline" disabled={!banHandle} onClick={() => act(`/api/admin/users/${banHandle}`, { status: "active" }, `คืนสิทธิ์ @${banHandle} แล้ว`)}>คืนสิทธิ์</Button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">ผู้ใช้ที่ถูกระงับจะเข้าสู่ระบบไม่ได้ และโพสต์ที่รอตรวจของเขาจะถูกนำออก</p>
        </div>
      )}

      {tab === "demo" && <DemoPanel onChange={load} />}

      {tab === "errors" && <ErrorsPanel alertsEnabled={o.alertsEnabled} cronEnabled={o.cronEnabled} onChange={load} />}

      {tab === "logs" && (
        <div className="glass overflow-x-auto rounded-2xl">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-border text-xs text-muted-foreground"><tr><th className="p-3">เวลา</th><th className="p-3">ผู้ดำเนินการ</th><th className="p-3">การกระทำ</th><th className="p-3">โพสต์</th></tr></thead>
            <tbody className="divide-y divide-border">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="whitespace-nowrap p-3">{new Date(l.createdAt).toLocaleString("th-TH")}</td>
                  <td className="p-3 text-xs">{actorTh(l.actor)}</td>
                  <td className="p-3">{ACTION_TH[l.action] ?? l.action}</td>
                  <td className="p-3">{l.postId && <Link href={`/post/${l.postId}`} className="text-primary hover:underline">{l.postId}</Link>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

type ErrorItem = { id: string; source: string; message: string; stack: string | null; path: string | null; method: string | null; count: number; resolved: boolean; firstSeen: string; lastSeen: string };
type Maint = { rateLimitsDeleted: number; orphanUploadsDeleted: number; blobFilesDeleted: number; errorEventsPruned: number; ms: number };
const SOURCE_TH: Record<string, string> = { api: "API", render: "หน้าเว็บ", client: "เบราว์เซอร์", cron: "งานตามรอบ" };

/** ข้อผิดพลาดของระบบ (error monitoring) + ปุ่มรันงานบำรุงรักษา */
function ErrorsPanel({ alertsEnabled, cronEnabled, onChange }: { alertsEnabled: boolean; cronEnabled: boolean; onChange: () => void }) {
  const [items, setItems] = useState<ErrorItem[] | null>(null);
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [maint, setMaint] = useState<Maint | null>(null);
  const [busy, setBusy] = useState(false);
  const { toast } = useApp();
  const load = useCallback(() => apiFetch<{ items: ErrorItem[] }>(`/api/admin/errors${all ? "?all=1" : ""}`).then((r) => setItems(r.items)).catch(() => {}), [all]);
  useEffect(() => {
    void load();
  }, [load]);
  const resolve = async (id: string, resolved: boolean) => {
    try {
      await apiFetch(`/api/admin/errors/${id}`, { body: { resolved } });
      toast(resolved ? "ทำเครื่องหมายว่าแก้แล้ว" : "เปิดใหม่แล้ว");
      await load();
      onChange();
    } catch {}
  };
  const runMaint = async () => {
    setBusy(true);
    try {
      const r = await apiFetch<Maint>("/api/admin/maintenance", { body: {} });
      setMaint(r);
      toast("รันงานบำรุงรักษาแล้ว");
    } catch {}
    setBusy(false);
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
        <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold", alertsEnabled ? "bg-type-prompt/15 text-type-prompt" : "bg-secondary text-muted-foreground")}>
          <Activity className="h-3.5 w-3.5" /> แจ้งเตือนทันที: {alertsEnabled ? "เปิด (ALERT_WEBHOOK_URL)" : "ยังไม่ตั้ง ALERT_WEBHOOK_URL"}
        </span>
        <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold", cronEnabled ? "bg-type-prompt/15 text-type-prompt" : "bg-gold/15 text-gold")}>
          งานล้างข้อมูลรายวัน: {cronEnabled ? "เปิด (Vercel Cron)" : "ยังไม่ตั้ง CRON_SECRET"}
        </span>
        <label className="ml-auto inline-flex items-center gap-1.5 text-muted-foreground"><input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /> แสดงที่แก้แล้ว</label>
        <Button variant="outline" size="sm" onClick={runMaint} disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} รันงานบำรุงรักษาตอนนี้</Button>
      </div>
      {maint && (
        <p className="rounded-xl border border-border bg-background/50 p-3 text-[13px]">
          ล้าง rate_limits {maint.rateLimitsDeleted} แถว · ลบรูปที่ไม่ได้ใช้ {maint.orphanUploadsDeleted} รูป (ไฟล์ใน Blob {maint.blobFilesDeleted}) · ลบบันทึกข้อผิดพลาดเก่า {maint.errorEventsPruned} · {maint.ms} ms
        </p>
      )}
      {!items ? (
        <div className="grid h-24 place-items-center"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
      ) : !items.length ? (
        <Empty text="ไม่มีข้อผิดพลาดค้างอยู่" />
      ) : (
        <div className="space-y-2">
          {items.map((e) => (
            <div key={e.id} className={cn("glass rounded-2xl p-4", e.resolved && "opacity-60")}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-[11.5px] text-muted-foreground">
                    <span className="mr-1.5 rounded-full bg-destructive/15 px-2 py-0.5 font-semibold text-destructive">{SOURCE_TH[e.source] ?? e.source}</span>
                    {e.method} {e.path} · เกิด {e.count.toLocaleString()} ครั้ง · ล่าสุด {new Date(e.lastSeen).toLocaleString("th-TH")}
                  </p>
                  <p className="mt-1 break-words font-mono text-[12.5px]">{e.message}</p>
                </div>
                <div className="flex gap-1.5">
                  {e.stack && <Button variant="ghost" size="sm" onClick={() => setOpen(open === e.id ? null : e.id)}>{open === e.id ? "ซ่อน stack" : "ดู stack"}</Button>}
                  <Button variant="outline" size="sm" onClick={() => resolve(e.id, !e.resolved)}>{e.resolved ? "เปิดใหม่" : <><Check className="h-4 w-4" /> แก้แล้ว</>}</Button>
                </div>
              </div>
              {open === e.id && e.stack && <pre className="mt-2 max-h-64 overflow-auto rounded-xl bg-background/70 p-3 text-[11px] leading-relaxed">{e.stack}</pre>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

type DemoStatus = { users: number; posts: number; withImage: number; ledger: number; plannedPosts: number; plannedUsers: number; postIds: string[] };

/** สร้าง/ลบข้อมูลทดสอบ (ผู้ใช้จำลอง + Prompt สร้างภาพ + กิจกรรมจำลอง) */
function DemoPanel({ onChange }: { onChange: () => void }) {
  const [st, setSt] = useState<DemoStatus | null>(null);
  const [busy, setBusy] = useState<"seed" | "clear" | null>(null);
  const [confirm, setConfirm] = useState(false);
  const { toast } = useApp();
  const load = useCallback(() => apiFetch<DemoStatus>("/api/admin/demo").then(setSt).catch(() => {}), []);
  useEffect(() => {
    void load();
  }, [load]);

  const run = async (kind: "seed" | "clear") => {
    setBusy(kind);
    try {
      if (kind === "seed") {
        const r = await apiFetch<{ stats: { users: number; posts: number; images: number; ratings: number; comments: number; copies: number } }>("/api/admin/demo", { method: "POST", body: {} });
        toast(`สร้างแล้ว: ผู้ใช้จำลอง ${r.stats.users} · โพสต์ ${r.stats.posts} (มีรูป ${r.stats.images}) · ดาว ${r.stats.ratings} · คอมเมนต์ ${r.stats.comments}`);
      } else {
        const r = await apiFetch<{ removedUsers: number; removedPosts: number }>("/api/admin/demo", { method: "DELETE" });
        toast(`ลบผู้ใช้จำลอง ${r.removedUsers} บัญชี และโพสต์ ${r.removedPosts} โพสต์แล้ว`);
      }
      setConfirm(false);
      await load();
      onChange();
    } catch {}
    setBusy(null);
  };

  return (
    <div className="glass max-w-2xl space-y-4 rounded-2xl p-5">
      <div>
        <p className="flex items-center gap-2 font-display text-lg font-bold"><FlaskConical className="h-5 w-5 text-gold" /> ข้อมูลทดสอบ</p>
        <p className="mt-1 text-sm text-muted-foreground">
          สร้างผู้ใช้จำลอง {st?.plannedUsers ?? 30} บัญชี + Prompt สร้างภาพ {st?.plannedPosts ?? 18} โพสต์ ({st?.postIds[0]}–{st?.postIds.at(-1)}) พร้อมดาว บันทึก คอมเมนต์ คัดลอก และยอดวิวย้อนหลัง 14 วัน
          โดยเทน้ำหนักไปที่ Prompt สร้างภาพ ทุกบัญชีมีป้าย “จำลอง” บนหน้าเว็บ
        </p>
      </div>
      {st && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[["ผู้ใช้จำลอง", st.users], ["โพสต์จำลอง", st.posts], ["มีรูปผลลัพธ์", `${st.withImage}/${st.posts || st.plannedPosts}`], ["รายการยอดที่เพิ่ม", st.ledger]].map(([k, v]) => (
            <div key={k as string} className="rounded-xl border border-border bg-background/50 p-3">
              <p className="text-[11.5px] text-muted-foreground">{k}</p>
              <p className="font-display text-xl font-bold">{v}</p>
            </div>
          ))}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => run("seed")} disabled={!!busy}>
          {busy === "seed" ? <Loader2 className="h-4 w-4 animate-spin" /> : <FlaskConical className="h-4 w-4" />}
          {st?.users ? "สร้างใหม่ทั้งชุด" : "สร้างข้อมูลทดสอบ"}
        </Button>
        {!confirm ? (
          <Button variant="outline" onClick={() => setConfirm(true)} disabled={!!busy || !st?.users}><Trash2 className="h-4 w-4" /> ลบข้อมูลทดสอบทั้งหมด</Button>
        ) : (
          <>
            <Button variant="outline" className="border-destructive/60 text-destructive" onClick={() => run("clear")} disabled={!!busy}>{busy === "clear" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />} ยืนยันลบ</Button>
            <Button variant="ghost" onClick={() => setConfirm(false)} disabled={!!busy}>ยกเลิก</Button>
          </>
        )}
      </div>
      <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
        <li>กด “สร้างใหม่ทั้งชุด” ซ้ำได้ ระบบจะลบชุดเดิมก่อนเสมอ ตัวเลขจึงไม่ซ้อนกัน</li>
        <li>ลบแล้ว: ผู้ใช้จำลอง โพสต์ ดาว บันทึก คอมเมนต์ การติดตาม ถูกลบทั้งหมด และยอดคัดลอก/วิวที่เพิ่มให้โพสต์จริงถูกหักคืน</li>
        <li>รูปผลลัพธ์: วางไฟล์ {st?.postIds[0]}.webp … ที่ public/images/posts แล้ว deploy รูปจะผูกกับโพสต์เองตอน build</li>
      </ul>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">{text}</p>;
}

/** ตั้งผู้ดูแลคนแรกด้วยรหัสจาก ADMIN_BOOTSTRAP_TOKEN */
export function AdminBootstrap() {
  const [token, setToken] = useState("");
  const { toast, refreshMe } = useApp();
  const router = useRouter();
  const go = async () => {
    try {
      await apiFetch("/api/admin/bootstrap", { body: { token } });
      toast("ตั้งเป็นผู้ดูแลแล้ว");
      await refreshMe();
      router.refresh();
    } catch {}
  };
  return (
    <div className="glass mx-auto max-w-md rounded-3xl p-6 text-center">
      <KeyRound className="mx-auto mb-3 h-8 w-8 text-primary" />
      <h1 className="font-display text-xl font-bold">ส่วนนี้สำหรับผู้ดูแล</h1>
      <p className="mt-1 text-sm text-muted-foreground">ถ้าคุณเป็นเจ้าของเว็บ ใส่รหัส ADMIN_BOOTSTRAP_TOKEN ที่ตั้งไว้ใน Vercel เพื่อตั้งบัญชีนี้เป็นผู้ดูแล</p>
      <div className="mt-4 flex gap-2">
        <input type="password" value={token} onChange={(e) => setToken(e.target.value)} aria-label="รหัสผู้ดูแล" className="h-10 min-w-0 flex-1 rounded-full border border-border bg-background/60 px-4 text-sm outline-none focus:border-primary" />
        <Button onClick={go} disabled={token.length < 12}>ยืนยัน</Button>
      </div>
    </div>
  );
}
