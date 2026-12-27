"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PostView } from "@/lib/data";
import { apiFetch, qs } from "./api";

export interface PostQuery {
  tab?: string;
  cat?: string | null;
  profession?: string | null;
  q?: string;
  tags?: string[];
  sort?: string;
  author?: string;
  saved?: boolean;
  limit?: number;
}

interface List {
  /** เงื่อนไขที่ใช้โหลดรายการนี้ — null คือยังไม่เคยโหลด */
  key: string | null;
  items: PostView[];
  cursor: number | null;
  /** ไม่มีโพสต์ที่ตรงทุกคำ รายการนี้คือที่ใกล้เคียง */
  approx: boolean;
}

/**
 * รายการล่าสุดของแต่ละเงื่อนไข (ในหน่วยความจำของแท็บนี้เท่านั้น)
 * กดกลับจากหน้าโพสต์แล้วได้การ์ดชุดเดิม ลำดับเดิม หน้าจึงอยู่ตรงใบที่เพิ่งเปิด แม้จะกด "ดูเพิ่ม" ไปแล้ว
 */
const kept = new Map<string, List>();
const KEEP = 12;
let wentBackAt = 0;
if (typeof window !== "undefined") {
  // capture: ต้องรู้ก่อนที่ Next จะเริ่มวาดหน้าเดิม
  window.addEventListener("popstate", () => (wentBackAt = Date.now()), true);
}
const goingBack = () => Date.now() - wentBackAt < 3000;

/** เรียกหลังสร้าง แก้ไข หรือลบโพสต์ เพื่อไม่ให้รายการเดิมโชว์ของเก่า */
export const forgetLists = () => kept.clear();

async function fetchPage(key: string, cursor: number, signal: AbortSignal) {
  const q = JSON.parse(key) as PostQuery;
  return apiFetch<{ items: PostView[]; nextCursor: number | null; approx?: boolean }>(
    "/api/posts" +
      qs({ tab: q.tab, cat: q.cat, profession: q.profession, q: q.q, tags: q.tags?.join(","), sort: q.sort, author: q.author, saved: q.saved, limit: q.limit ?? 12, cursor }),
    { signal, quiet: true },
  );
}

/**
 * ดึงรายการโพสต์แบบแบ่งหน้า (โหลดเพิ่มได้) และยกเลิกคำขอเก่าเมื่อเงื่อนไขเปลี่ยน
 * initial = รายการจากเซิร์ฟเวอร์ที่ใช้ร่วมกันทุกคน · viewerId = ผู้ที่เข้าสู่ระบบ ใช้เติม "บันทึกไว้" ของเขาลงในรายการนั้น
 */
export function usePosts(query: PostQuery, opts: { enabled?: boolean; initial?: PostView[]; initialCursor?: number | null; viewerId?: string | null } = {}) {
  const { enabled = true, viewerId } = opts;
  const key = JSON.stringify(query);
  const [list, setList] = useState<List>(
    () => (goingBack() && kept.get(key)) || { key: opts.initial ? key : null, items: opts.initial ?? [], cursor: opts.initialCursor ?? null, approx: false },
  );
  const [loading, setLoading] = useState(enabled && list.key === null);
  const [error, setError] = useState<string | null>(null);
  const ctrl = useRef<AbortController | null>(null);
  /** เงื่อนไขของรายการที่มีอยู่แล้ว — ตรงกับ key ปัจจุบันแปลว่าไม่ต้องโหลดซ้ำ */
  const have = useRef(list.key);
  /** รายการจากเซิร์ฟเวอร์ที่ยังไม่มีข้อมูลเฉพาะผู้ใช้ */
  const shared = useRef(!!opts.initial && list.items === opts.initial);

  const load = useCallback(
    async (from: number, replace: boolean) => {
      ctrl.current?.abort();
      const c = new AbortController();
      ctrl.current = c;
      if (replace) have.current = null;
      setLoading(true);
      setError(null);
      try {
        const r = await fetchPage(key, from, c.signal);
        if (replace) {
          have.current = key;
          shared.current = false;
        }
        setList((prev) => ({
          key,
          items: replace ? r.items : [...prev.items, ...r.items.filter((x) => !prev.items.some((p) => p.id === x.id))],
          cursor: r.nextCursor,
          approx: !!r.approx,
        }));
      } catch (e) {
        if ((e as Error).name !== "AbortError") setError((e as Error).message);
      } finally {
        if (ctrl.current === c) setLoading(false);
      }
    },
    [key],
  );

  useEffect(() => {
    if (!enabled || have.current === key) return;
    void load(0, true);
    return () => ctrl.current?.abort();
  }, [enabled, key, load]);

  // การ์ดจากเซิร์ฟเวอร์แสดงอยู่แล้ว: เติมเฉพาะข้อมูลของผู้ใช้ลงการ์ดใบเดิม ไม่สลับลำดับ — ถ้าพลาดก็ยังเห็นรายการเดิม
  useEffect(() => {
    if (!viewerId || !shared.current || have.current !== key) return;
    const c = new AbortController();
    fetchPage(key, 0, c.signal).then(
      (r) => {
        shared.current = false;
        const mine = new Map(r.items.map((p) => [p.id, p]));
        setList((prev) => (prev.key === key ? { ...prev, items: prev.items.map((p) => mine.get(p.id) ?? p) } : prev));
      },
      () => {},
    );
    return () => c.abort();
  }, [viewerId, key]);

  useEffect(() => {
    if (list.key === null) return;
    kept.delete(list.key);
    kept.set(list.key, list);
    if (kept.size > KEEP) kept.delete(kept.keys().next().value!);
  }, [list]);

  return {
    items: list.items,
    approx: list.approx,
    loading,
    error,
    /** รายการที่เห็นอยู่ยังเป็นของเงื่อนไขก่อนหน้า */
    stale: list.key !== null && list.key !== key,
    hasMore: list.cursor !== null,
    /** gone = จำนวนใบที่เพิ่งหลุดจากรายการนี้ ต้องถอยจุดเริ่มเท่ากันจึงไม่ข้ามใบถัดไป */
    loadMore: (gone = 0) => list.cursor !== null && load(Math.max(0, list.cursor - gone), false),
    reload: () => load(0, true),
  };
}
