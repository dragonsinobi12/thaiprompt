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

/** ดึงรายการโพสต์แบบแบ่งหน้า (โหลดเพิ่มได้) และยกเลิกคำขอเก่าเมื่อเงื่อนไขเปลี่ยน */
export function usePosts(query: PostQuery, opts: { enabled?: boolean; initial?: PostView[]; initialCursor?: number | null } = {}) {
  const enabled = opts.enabled ?? true;
  const key = JSON.stringify(query);
  const [items, setItems] = useState<PostView[]>(opts.initial ?? []);
  const [cursor, setCursor] = useState<number | null>(opts.initial ? (opts.initialCursor ?? null) : null);
  const [loading, setLoading] = useState(enabled && !opts.initial);
  const [error, setError] = useState<string | null>(null);
  const ctrl = useRef<AbortController | null>(null);
  const first = useRef(!!opts.initial);

  const load = useCallback(
    async (from: number, replace: boolean) => {
      ctrl.current?.abort();
      const c = new AbortController();
      ctrl.current = c;
      setLoading(true);
      setError(null);
      try {
        const q = JSON.parse(key) as PostQuery;
        const r = await apiFetch<{ items: PostView[]; nextCursor: number | null }>(
          "/api/posts" +
            qs({ tab: q.tab, cat: q.cat, profession: q.profession, q: q.q, tags: q.tags?.join(","), sort: q.sort, author: q.author, saved: q.saved, limit: q.limit ?? 12, cursor: from }),
          { signal: c.signal, quiet: true },
        );
        setItems((prev) => (replace ? r.items : [...prev, ...r.items.filter((x) => !prev.some((p) => p.id === x.id))]));
        setCursor(r.nextCursor);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setError((e as Error).message);
      } finally {
        if (ctrl.current === c) setLoading(false);
      }
    },
    [key],
  );

  useEffect(() => {
    if (!enabled) return;
    if (first.current) {
      // มีข้อมูลจากเซิร์ฟเวอร์แสดงอยู่แล้ว โหลดเบื้องหลังเพื่อเติมข้อมูลเฉพาะผู้ใช้ (บันทึกไว้/ดาวของฉัน) — ถ้าพลาดก็ยังเห็นรายการเดิม
      first.current = false;
      void load(0, true);
      return;
    }
    void load(0, true);
    return () => ctrl.current?.abort();
  }, [enabled, load]);

  return {
    items,
    setItems,
    loading,
    error,
    hasMore: cursor !== null,
    loadMore: () => cursor !== null && load(cursor, false),
    reload: () => load(0, true),
  };
}
