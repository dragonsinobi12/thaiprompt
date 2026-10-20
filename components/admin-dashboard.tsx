"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Ban, BookOpen, Check, ClipboardList, Flag, Gift, KeyRound, Loader2, MessageSquare, RefreshCw, ShieldCheck, X } from "lucide-react";
import type { PostView } from "@/lib/data";
import type { ModerationResult } from "@/lib/db/schema";
import { apiFetch } from "@/lib/client/api";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { PostCover } from "@/components/post-cover";
import { TYPE_META } from "@/components/type-meta";

interface Queue {
  overview: { users: number; posts: Record<string, number>; openReports: number; pendingComments: number; pendingClaims: number; openaiEnabled: boolean; blobEnabled: boolean };
  pending: PostView[];
  reports: { id: string; reason: string; detail: string | null; createdAt: string; postId: string | null; postTitle: string | null; postStatus: string | null; reporter: string | null }[];
  comments: { id: string; body: string; postId: string; moderation: ModerationResult | null; createdAt: string; author: string | null }[];
  claims: { id: string; status: string; contact: string | null; createdAt: string; reward: string; kind: string; user: string; userName: string }[];
}
type Log = { id: string; postId: string | null; actor: string; action: string; createdAt: string };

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
  const [tab, setTab] = useState<"posts" | "reports" | "comments" | "claims" | "logs" | "users">("posts");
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
    ["logs", BookOpen, "บันทึก", 0],
  ] as const;

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[clamp(26px,4vw,36px)] font-bold tracking-tight">ผู้ดูแลระบบ</h1>
          <p className="text-sm text-muted-foreground">ตรวจโพสต์ที่ระบบ AI/Knowledge Base ส่งมาให้ จัดการรายงาน และอนุมัติรางวัล</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void load()}><RefreshCw className="h-4 w-4" /> รีเฟรช</Button>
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
          {q.pending.length === 0 && <Empty text="ไม่มีโพสต์รอตรวจ 🎉" />}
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
                <b>{c.reward}</b> · {c.userName} (@{c.user}) · <span className="text-muted-foreground">{c.status}</span>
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

      {tab === "logs" && (
        <div className="glass overflow-x-auto rounded-2xl">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-border text-xs text-muted-foreground"><tr><th className="p-3">เวลา</th><th className="p-3">ผู้ดำเนินการ</th><th className="p-3">การกระทำ</th><th className="p-3">โพสต์</th></tr></thead>
            <tbody className="divide-y divide-border">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="whitespace-nowrap p-3">{new Date(l.createdAt).toLocaleString("th-TH")}</td>
                  <td className="p-3 font-mono text-xs">{l.actor.length > 12 ? l.actor.slice(0, 8) + "…" : l.actor}</td>
                  <td className="p-3">{l.action}</td>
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
      <h1 className="font-display text-xl font-bold">เฉพาะผู้ดูแลระบบ</h1>
      <p className="mt-1 text-sm text-muted-foreground">หากคุณเป็นเจ้าของเว็บ ใส่รหัส ADMIN_BOOTSTRAP_TOKEN ที่ตั้งไว้ใน Vercel เพื่อตั้งบัญชีนี้เป็นผู้ดูแล</p>
      <div className="mt-4 flex gap-2">
        <input type="password" value={token} onChange={(e) => setToken(e.target.value)} aria-label="รหัสผู้ดูแล" className="h-10 min-w-0 flex-1 rounded-full border border-border bg-background/60 px-4 text-sm outline-none focus:border-primary" />
        <Button onClick={go} disabled={token.length < 12}>ยืนยัน</Button>
      </div>
    </div>
  );
}
