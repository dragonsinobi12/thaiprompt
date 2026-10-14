"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";
import { LogOut } from "lucide-react";
import { useApp } from "@/lib/store";
import { Avatar } from "@/components/avatar";
import { Button, buttonVariants } from "@/components/ui/button";
import { PostCard } from "@/components/post-card";
import { BackLink } from "@/components/post-detail";

const panel = "glass mb-5 rounded-3xl p-5 sm:p-7";
const PROVIDER: Record<string, string> = { google: "Google", facebook: "Facebook", line: "LINE", demo: "บัญชีเดโม" };

export function ProfileView() {
  const { user, authLoading, posts, solved, openCompose } = useApp();

  if (authLoading) return <div className="h-40 animate-pulse rounded-3xl bg-secondary/50" />;
  if (!user)
    return (
      <div className="mx-auto max-w-sm py-10 text-center">
        <h1 className="mb-1.5 font-display text-2xl font-bold">ยังไม่ได้เข้าสู่ระบบ</h1>
        <p className="mb-5 text-sm text-muted-foreground">เข้าสู่ระบบใน 1 คลิกเพื่อดูโปรไฟล์และผลงานของคุณ</p>
        <Link href="/login?callbackUrl=%2Fprofile" className={buttonVariants()}>เข้าสู่ระบบ</Link>
      </div>
    );

  const mine = posts.filter((p) => p.mine);
  const bm = posts.filter((p) => p.bookmarked).length;
  const totalCopies = mine.reduce((a, p) => a + p.copies, 0);

  return (
    <>
      <BackLink />
      <section className={panel}>
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={user.name} src={user.image} className="h-16 w-16 text-2xl" />
          <div className="min-w-[180px] flex-1">
            <h1 className="font-display text-2xl font-bold leading-tight">{user.name}</h1>
            <p className="text-[13.5px] text-muted-foreground">
              {user.email || "ไม่มีอีเมล"} · เข้าสู่ระบบด้วย {PROVIDER[user.provider] ?? user.provider}
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => signOut({ callbackUrl: "/" })}><LogOut className="h-4 w-4" /> ออกจากระบบ</Button>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[[mine.length, "โพสต์ที่เผยแพร่"], [totalCopies.toLocaleString(), "ครั้งที่ถูกคัดลอก"], [solved, "โจทย์ฝึกซ้อมที่ผ่าน"], [bm, "บันทึกไว้"]].map(([v, l]) => (
            <div key={l as string} className="rounded-2xl border border-border bg-background/40 px-4 py-3">
              <b className="block font-display text-2xl">{v}</b><small className="text-xs text-muted-foreground">{l}</small>
            </div>
          ))}
        </div>
      </section>

      <section className={panel}>
        <h2 className="mb-3 font-display text-lg font-bold">ความคืบหน้าโหมดฝึกซ้อม</h2>
        <div className="mb-3 h-2 overflow-hidden rounded-full bg-secondary">
          <i className="block h-full rounded-full bg-gradient-to-r from-primary to-accent" style={{ width: `${Math.min(100, solved * 25)}%` }} />
        </div>
        <Link href="/practice" className="text-sm font-semibold text-primary hover:underline">ฝึกต่อ →</Link>
      </section>

      <section className={panel}>
        <h2 className="mb-1 font-display text-lg font-bold">เหรียญตรา</h2>
        <p className="mb-3 text-[13.5px] text-muted-foreground">ได้รับเมื่อโพสต์ของคุณมีคะแนนเฉลี่ยสูงจากผู้ให้คะแนนจำนวนมากพอ</p>
        <div className="flex flex-wrap gap-2 text-sm">
          <span className="rounded-full bg-type-prompt/12 px-3 py-1 text-type-prompt">🔰 สมาชิกใหม่</span>
          <span className="rounded-full bg-secondary px-3 py-1 opacity-60">⭐ ผู้สร้างยอดนิยม — ยังไม่ได้รับ</span>
          <span className="rounded-full bg-secondary px-3 py-1 opacity-60">🎯 นักฝึกซ้อม — ทำครบ 4 โจทย์</span>
        </div>
      </section>

      <h2 className="mb-3 font-display text-lg font-bold">โพสต์ของฉัน ({mine.length})</h2>
      {mine.length ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {mine.map((p) => <PostCard key={p.id} post={p} />)}
        </div>
      ) : (
        <div className="py-10 text-center text-muted-foreground">
          <b className="mb-2 block text-foreground/80">ยังไม่ได้เผยแพร่โพสต์</b>
          <Button size="sm" onClick={openCompose}>+ สร้างโพสต์แรก</Button>
        </div>
      )}
    </>
  );
}
