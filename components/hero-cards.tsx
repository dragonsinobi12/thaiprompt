"use client";

import { useEffect, useRef, useState, type FocusEvent, type MouseEvent, type PointerEvent } from "react";
import Link from "next/link";
import { ArrowUpRight, Shuffle } from "lucide-react";
import { setOpening, type OpeningPost } from "@/lib/client/opening-post";
import { PostCover } from "@/components/post-cover";
import { PostMorph } from "@/components/post-morph";
import { TitleText } from "@/components/title-text";

/** จำนวนใบที่เห็นพร้อมกัน ใบที่เหลือซ้อนรออยู่หลังกอง */
const SHOWN = 3;
/** ชื่อบนใบข้างเว้นด้านที่ใบกลางทับอยู่ จึงอ่านได้ครบ */
const TITLE_PAD = ["pl-3.5 pr-9 2xl:pr-5", "px-3.5", "pl-9 pr-3.5 2xl:pl-5"];
const OUT = "cubic-bezier(.23,1,.32,1)";
const SPRING = "cubic-bezier(.34,1.56,.64,1)";
const clamp = (v: number, max: number) => Math.max(-max, Math.min(max, v));
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type Held = { pointer: number; x: number; y: number; dx: number; dy: number; speed: number; at: number; moved: boolean };

function DeckCard({ post: p, slot, picked, onPick, onToss }: { post: OpeningPost; slot: number; picked: boolean; onPick: (on: boolean) => void; onToss?: () => void }) {
  const grab = useRef<HTMLDivElement>(null);
  const face = useRef<HTMLSpanElement>(null);
  const light = useRef<HTMLSpanElement>(null);
  const tilt = useRef({ frame: 0, last: 0, x: 0, y: 0, toX: 0, toY: 0 });
  const held = useRef<Held | null>(null);
  const dropped = useRef(false);
  const waiting = slot >= SHOWN;

  useEffect(() => {
    const t = tilt.current;
    return () => cancelAnimationFrame(t.frame);
  }, []);

  /** เอียงเข้าหาจุดที่ชี้แบบหน่วงนิด ๆ — เขียน transform ตรงที่ชั้นเดียว ไม่ผ่าน state จึงไม่ต้องวาดการ์ดใหม่ทุกเฟรม */
  const aim = (x: number, y: number) => {
    const t = tilt.current;
    t.toX = x;
    t.toY = y;
    if (t.frame) return;
    t.last = performance.now();
    const step = (now: number) => {
      const k = 1 - Math.exp(-(now - t.last) / 85);
      t.last = now;
      t.x += (t.toX - t.x) * k;
      t.y += (t.toY - t.y) * k;
      const done = Math.abs(t.toX - t.x) + Math.abs(t.toY - t.y) < 0.004;
      if (done) [t.x, t.y] = [t.toX, t.toY];
      if (face.current) face.current.style.transform = t.x || t.y ? `perspective(760px) rotateX(${(-t.y * 8).toFixed(2)}deg) rotateY(${(t.x * 10).toFixed(2)}deg)` : "";
      if (light.current) light.current.style.transform = `translate3d(${(t.x * 34).toFixed(1)}%, ${(t.y * 34).toFixed(1)}%, 0)`;
      t.frame = done ? 0 : requestAnimationFrame(step);
    };
    t.frame = requestAnimationFrame(step);
  };

  const enter = (e: PointerEvent) => e.pointerType === "mouse" && onPick(true);
  const leave = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || held.current?.moved) return;
    held.current = null;
    onPick(false);
    aim(0, 0);
  };
  const down = (e: PointerEvent<HTMLElement>) => {
    dropped.current = false;
    if (e.button || held.current) return;
    held.current = { pointer: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, speed: 0, at: e.timeStamp, moved: false };
  };
  const move = (e: PointerEvent<HTMLElement>) => {
    const h = held.current;
    if (!h || h.pointer !== e.pointerId) {
      if (e.pointerType !== "mouse" || reduced()) return;
      const r = e.currentTarget.getBoundingClientRect();
      return aim(clamp(((e.clientX - r.left) / r.width) * 2 - 1, 1), clamp(((e.clientY - r.top) / r.height) * 2 - 1, 1));
    }
    const dx = e.clientX - h.x;
    const dy = e.clientY - h.y;
    if (!h.moved) {
      if (Math.hypot(dx, dy) < 6) return; // มือสั่นเล็กน้อยยังนับเป็นการกดเปิด
      h.moved = true;
      e.currentTarget.setPointerCapture(h.pointer);
      e.currentTarget.dataset.held = "";
      onPick(true);
      aim(0, 0);
    }
    h.speed = h.speed * 0.6 + ((dx - h.dx) / Math.max(1, e.timeStamp - h.at)) * 0.4;
    Object.assign(h, { dx, dy: clamp(dy * 0.7, 70), at: e.timeStamp });
    grab.current!.style.transform = `translate3d(${h.dx}px, ${h.dy}px, 0) rotate(${clamp(h.dx * 0.05, 10)}deg)`;
  };
  const drop = (e: PointerEvent<HTMLElement>) => {
    const h = held.current;
    if (!h || h.pointer !== e.pointerId) return;
    held.current = null;
    if (!h.moved) return;
    dropped.current = true;
    delete e.currentTarget.dataset.held;
    const el = grab.current!;
    const from = el.style.transform;
    const calm = reduced();
    el.style.transform = "";
    const flicked = Math.abs(h.speed) > 0.45 && Math.abs(h.dx) > 24 && e.timeStamp - h.at < 80; // หยุดมือก่อนปล่อย ไม่นับเป็นการปัด
    if (onToss && e.type === "pointerup" && (Math.abs(h.dx) > 80 || flicked)) {
      const side = Math.sign(h.dx);
      const to = calm ? from : `translate3d(${h.dx + side * 130}px, ${h.dy + 12}px, 0) rotate(${side * 16}deg) scale(.92)`;
      const away = el.animate([{ transform: from, opacity: 1 }, { transform: to, opacity: 0 }], { duration: calm ? 160 : 260, easing: OUT, fill: "forwards" });
      setTimeout(() => away.cancel(), 420); // ตอนนี้ใบนี้ซ่อนอยู่หลังกองแล้ว คืนท่าได้โดยไม่เห็นการกระพริบ
      onToss();
    } else {
      el.animate([{ transform: from }, { transform: "none" }], { duration: calm ? 180 : 460, easing: calm ? OUT : SPRING });
    }
    if (e.pointerType !== "mouse" || !e.currentTarget.matches(":hover")) onPick(false); // จอสัมผัสไม่มีการชี้ค้าง ปล่อยแล้วคืนท่าเสมอ
  };

  return (
    <li
      data-slot={waiting ? "back" : slot}
      data-picked={picked ? "" : undefined}
      inert={waiting}
      className="deck-card"
      onPointerEnter={enter}
      onPointerLeave={leave}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={drop}
      onPointerCancel={drop}
      onDragStart={(e) => e.preventDefault()}
      onFocus={(e: FocusEvent) => e.target.matches(":focus-visible") && onPick(true)}
      onBlur={() => onPick(false)}
      onClickCapture={(e: MouseEvent) => {
        if (!dropped.current) return;
        // เพิ่งวางการ์ดที่ลากมา ไม่ใช่การกดเปิด
        dropped.current = false;
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <div ref={grab}>
        <Link href={`/post/${p.id}`} draggable={false} onClick={() => setOpening(p, "hero")} className="block rounded-2xl">
          <span ref={face} className="deck-face">
            <PostMorph id={p.id} from="hero">
              <span className="deck-picture">
                <PostCover post={p} wide />
              </span>
            </PostMorph>
            <span className={`deck-title ${TITLE_PAD[slot] ?? "px-3.5"}`}>
              <span className="line-clamp-3 text-balance"><TitleText>{p.title}</TitleText></span>
            </span>
            <span aria-hidden className="deck-shine"><span ref={light} /></span>
            <span aria-hidden className="deck-open"><ArrowUpRight className="h-[18px] w-[18px]" /></span>
          </span>
        </Link>
      </div>
    </li>
  );
}

/**
 * การ์ดบนส่วนหัวหน้าแรก: โพสต์จริงที่มีรูป เห็นทีละสามใบ เรียงเหมือนไพ่ในมือ
 * - ชี้: ใบนั้นตั้งตรง ยกขึ้น เอียงตามเมาส์ ใบข้าง ๆ หลบให้เห็นเต็มใบ
 * - หยิบลากไปด้านข้างแล้วปล่อย: เปลี่ยนเป็นใบถัดไป ทำแบบเดียวกันได้ด้วยปุ่ม "ดูใบอื่น" โดยไม่ต้องลาก (WCAG 2.5.7)
 * - เครื่องที่ปิดแอนิเมชัน: ไม่เอียงและไม่บินเข้า เหลือการเลื่อนสั้น ๆ (ท่าทั้งหมดอยู่ใน globals.css หัวข้อ .deck)
 * จอเล็กไม่แสดง เพื่อให้เห็นรายการ Prompt เร็วขึ้น (รูปเป็น lazy จึงไม่ถูกโหลดบนมือถือ)
 */
export function HeroCards({ posts }: { posts: OpeningPost[] }) {
  /** ลำดับของโพสต์ในกอง: สามตัวแรก = ซ้าย กลาง ขวา */
  const [order, setOrder] = useState(() => posts.map((_, i) => i));
  const [picked, setPicked] = useState<number | null>(null);
  if (posts.length < SHOWN) return null;
  const more = posts.length > SHOWN;

  const toss = (slot: number) => {
    setPicked(null);
    setOrder((o) => {
      const next = [...o];
      const [gone] = next.splice(slot, 1, o[SHOWN]);
      next.splice(SHOWN, 1);
      return [...next, gone];
    });
  };

  return (
    <div className="deck" data-picked={picked ?? undefined}>
      <ul aria-label="ตัวอย่างโพสต์ในคลัง">
        {posts.map((p, i) => {
          const slot = order.indexOf(i);
          return (
            <DeckCard
              key={p.id}
              post={p}
              slot={slot}
              picked={picked === slot}
              onPick={(on) => setPicked((now) => (on ? slot : now === slot ? null : now))}
              onToss={more ? () => toss(slot) : undefined}
            />
          );
        })}
      </ul>
      {more && (
        <button type="button" onClick={() => setOrder(([first, ...rest]) => [...rest, first])} className="deck-next">
          <Shuffle className="h-3.5 w-3.5" aria-hidden /> ดูใบอื่น
        </button>
      )}
    </div>
  );
}
