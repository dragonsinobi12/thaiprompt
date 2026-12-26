"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Heart, Trash2 } from "lucide-react";
import type { PostComment } from "@/lib/data";
import { apiFetch } from "@/lib/client/api";
import { FEATURES } from "@/lib/features";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/avatar";
import { DemoBadge } from "@/components/demo-badge";
import { Button } from "@/components/ui/button";

export function PostComments({ postId, count, canComment, isAdmin }: { postId: string; count: number; canComment: boolean; isAdmin: boolean }) {
  const { user, openGate, toast, requireLogin } = useApp();
  const [comments, setComments] = useState<PostComment[] | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  const load = useCallback(() => apiFetch<PostComment[]>(`/api/posts/${postId}/comments`, { quiet: true }).then(setComments).catch(() => setComments([])), [postId]);
  useEffect(() => void load(), [load]);

  /** ถูกใจคอมเมนต์ / กดซ้ำเพื่อยกเลิก (อัปเดตทันที แล้วใช้ค่าจริงจากเซิร์ฟเวอร์) */
  const like = async (c: PostComment) => {
    if (!requireLogin("การกดถูกใจความคิดเห็น")) return;
    const flip = (list: PostComment[] | null, liked: boolean, likes: number) => list?.map((x) => (x.id === c.id ? { ...x, liked, likes } : x)) ?? list;
    setComments((l) => flip(l, !c.liked, (c.likes ?? 0) + (c.liked ? -1 : 1)));
    try {
      const r = await apiFetch<{ liked: boolean; likes: number }>(`/api/comments/${c.id}/like`, { method: "POST", body: {} });
      setComments((l) => flip(l, r.liked, r.likes));
    } catch {
      setComments((l) => flip(l, !!c.liked, c.likes ?? 0));
    }
  };

  const send = async () => {
    if (!requireLogin("การแสดงความคิดเห็น")) return;
    setSending(true);
    try {
      const r = await apiFetch<{ status: string }>(`/api/posts/${postId}/comments`, { body: { text } });
      setText("");
      toast(r.status === "pending" ? "ความคิดเห็นของคุณรอผู้ดูแลตรวจก่อนแสดง" : "เพิ่มความคิดเห็นแล้ว");
      await load();
    } catch {}
    setSending(false);
  };

  const remove = async (id: string) => {
    await apiFetch(`/api/comments/${id}`, { method: "DELETE" }).catch(() => {});
    void load();
  };

  return (
    <section className="mt-10" aria-labelledby="cmt-h">
      <h2 id="cmt-h" className="mb-4 text-[18px] font-bold">ความคิดเห็น ({comments?.length ?? count})</h2>
      {comments === null ? (
        <div className="h-16 animate-pulse rounded-2xl bg-secondary/60" />
      ) : comments.length ? (
        <div className="space-y-5">
          {comments.map((c) => (
            <div key={c.id} className="flex gap-3">
              <Avatar name={c.who} src={c.image} frame={c.frame} />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-x-2">
                  <Link href={`/u/${c.handle}`} className="text-[14.5px] font-semibold hover:underline">{c.who}</Link>
                  {c.demo && <DemoBadge />}
                  <time className="text-[13px] text-muted-foreground">{c.at}</time>
                </p>
                <p className="mt-0.5 whitespace-pre-wrap break-words text-[15px]">{c.text}</p>
                {FEATURES.commentLikes && !c.at.includes("รอตรวจ") && (
                  <button
                    type="button"
                    onClick={() => void like(c)}
                    aria-pressed={!!c.liked}
                    aria-label={c.liked ? "ยกเลิกถูกใจความคิดเห็นนี้" : "ถูกใจความคิดเห็นนี้"}
                    className={cn("-ml-2 mt-0.5 inline-flex min-h-8 items-center gap-1 rounded-full px-2 text-[13px] font-medium transition-colors", c.liked ? "text-destructive" : "text-muted-foreground hover:text-foreground")}
                  >
                    <Heart className={cn("h-3.5 w-3.5", c.liked && "fill-current")} />
                    {c.likes ? c.likes : "ถูกใจ"}
                  </button>
                )}
              </div>
              {(c.mine || isAdmin) && (
                <button type="button" onClick={() => void remove(c.id)} aria-label="ลบความคิดเห็น" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-secondary hover:text-destructive">
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      ) : (
        <p className="text-[15px] text-muted-foreground">ลองใช้แล้วเป็นอย่างไร มาเล่าให้คนอื่นฟังเป็นคนแรกได้เลย</p>
      )}
      {!canComment ? null : user ? (
        <div className="mt-5 flex gap-3">
          <Avatar name={user.name} src={user.image} className="hidden sm:inline-flex" />
          <div className="min-w-0 flex-1">
            <textarea
              value={text}
              maxLength={1000}
              onChange={(e) => setText(e.target.value)}
              placeholder="เล่าว่าใช้กับงานอะไร และปรับตรงไหนเพิ่ม"
              aria-label="เขียนความคิดเห็น"
              className="min-h-[76px] w-full resize-y rounded-xl border border-muted-foreground/30 bg-background px-3.5 py-2.5 text-[16px] leading-7 outline-none transition-colors placeholder:text-muted-foreground/85 focus:border-primary focus:ring-2 focus:ring-primary/25"
            />
            <div className="mt-2 flex items-center justify-between gap-3">
              <p className="text-[13px] text-muted-foreground">อย่าลืมเอาข้อมูลส่วนตัวออกก่อนส่ง เช่น เบอร์โทร</p>
              <Button onClick={() => void send()} disabled={text.trim().length < 2 || sending}>ส่งความคิดเห็น</Button>
            </div>
          </div>
        </div>
      ) : (
        <p className="mt-5 flex flex-wrap items-center gap-3 text-[14.5px] text-muted-foreground">
          <Button size="sm" variant="outline" onClick={() => openGate("การแสดงความคิดเห็น")}>เข้าสู่ระบบ</Button> เพื่อร่วมแสดงความคิดเห็น
        </p>
      )}
    </section>
  );
}
