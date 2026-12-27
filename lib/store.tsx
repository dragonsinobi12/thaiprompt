"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { signOut, useSession } from "next-auth/react";
import { usePathname, useRouter } from "next/navigation";
import { hasPlaceholder } from "@/lib/format";
import type { PostView } from "./data";
import type { Me } from "./server/community";
import { apiFetch, ClientApiError, onApiError } from "./client/api";

export type Tab = "all" | "prompt" | "extension" | "ai";
export type Sort = "popular" | "rating" | "new" | "trending";

interface Ctx {
  /* auth */
  user: { id: string; name: string; image: string | null; handle: string; role: string; provider: string } | null;
  me: Me | null;
  refreshMe: () => Promise<void>;
  authLoading: boolean;
  requireLogin: (reason: string) => boolean;
  gate: { open: boolean; reason: string };
  openGate: (reason?: string) => void;
  closeGate: () => void;
  /* interactions (optimistic) */
  toggleBookmark: (p: Pick<PostView, "id" | "bookmarked">) => Promise<boolean | null>;
  rate: (id: string, stars: number) => Promise<{ rating: number; votes: number; myRating: number } | null>;
  copyPrompt: (p: Pick<PostView, "id" | "body">) => Promise<void>;
  /** อัปเดตสถานะโพสต์ที่แสดงอยู่หลายที่พร้อมกัน (เช่น บุ๊กมาร์กในฟีดและหน้ารายละเอียด) */
  patches: Record<string, Partial<PostView>>;
  /* feed filters */
  tab: Tab;
  setTab: (t: Tab) => void;
  cat: string | null;
  setCat: (c: string | null) => void;
  profession: string | null;
  setProfession: (p: string | null) => void;
  sort: Sort;
  setSort: (s: Sort) => void;
  query: string;
  setQuery: (q: string) => void;
  tags: string[];
  addTag: (t: string) => void;
  removeTag: (t: string) => void;
  clearSearch: () => void;
  /** กดโลโก้/เมนูหน้าแรก: ล้างตัวกรอง เลื่อนขึ้นบนสุด และโหลดฟีดใหม่ */
  goHome: () => void;
  homeNonce: number;
  /* ui */
  pickerOpen: boolean;
  openPicker: () => void;
  closePicker: () => void;
  openCompose: () => void;
  toast: (msg: string) => void;
  toastMsg: string | null;
}

const AppCtx = createContext<Ctx | null>(null);

export function useApp() {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useApp must be used inside <AppProvider>");
  return c;
}

/** รวมค่าที่เพิ่งเปลี่ยน (optimistic) เข้ากับโพสต์ที่ได้จากเซิร์ฟเวอร์ */
export function usePatched<T extends PostView>(p: T): T {
  const { patches } = useApp();
  const x = patches[p.id];
  return x ? { ...p, ...x } : p;
}

const PROF_KEY = "tp_profession";

export function AppProvider({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname() || "/";
  const [me, setMe] = useState<Me | null>(null);
  const [tab, setTab] = useState<Tab>("all");
  const [cat, setCat] = useState<string | null>(null);
  const [profession, setProfessionState] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>("popular");
  const [query, setQuery] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [gate, setGate] = useState({ open: false, reason: "" });
  const [pickerOpen, setPickerOpen] = useState(false);
  const [patches, setPatches] = useState<Record<string, Partial<PostView>>>({});
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(null), 2800);
  }, []);

  const user = useMemo(() => {
    const u = session?.user;
    if (!u?.id) return null;
    return { id: u.id, name: u.name, image: u.image ?? null, handle: u.handle, role: u.role, provider: u.provider };
  }, [session]);

  const refreshMe = useCallback(async () => {
    try {
      setMe(await apiFetch<Me | null>("/api/me", { quiet: true }));
    } catch {
      setMe(null);
    }
  }, []);

  // cookie ยังอยู่แต่ไม่มีบัญชีนี้ในฐานข้อมูลแล้ว (ถูกลบ/ย้ายฐานข้อมูล/ถูกระงับ) → ล้าง cookie ให้กลายเป็นผู้เยี่ยมชม
  const staleSession = status === "authenticated" && !session?.user?.id;
  useEffect(() => {
    if (staleSession) void signOut({ redirect: false });
  }, [staleSession]);

  useEffect(() => {
    if (status === "authenticated" && !staleSession) void refreshMe();
    if (status === "unauthenticated" || staleSession) setMe(null);
  }, [status, staleSession, refreshMe]);

  /* ผู้ใช้ใหม่/ยังไม่ยอมรับเงื่อนไขเวอร์ชันล่าสุด → พาไปหน้าต้อนรับ */
  const needsOnboarding = !!session?.user?.needsOnboarding;
  useEffect(() => {
    if (!needsOnboarding) return;
    if (["/welcome", "/terms", "/privacy", "/guidelines", "/login"].includes(pathname)) return;
    router.replace(`/welcome?next=${encodeURIComponent(pathname + window.location.search)}`);
  }, [needsOnboarding, pathname, router]);

  /* อาชีพที่เลือกไว้ (จำในเครื่อง) */
  useEffect(() => {
    try {
      const p = localStorage.getItem(PROF_KEY);
      if (p) setProfessionState(p);
    } catch {}
  }, []);
  const setProfession = useCallback((p: string | null) => {
    setProfessionState(p);
    try {
      if (p) localStorage.setItem(PROF_KEY, p);
      else localStorage.removeItem(PROF_KEY);
    } catch {}
  }, []);

  const openGate = useCallback((reason = "") => setGate({ open: true, reason }), []);
  const closeGate = useCallback(() => setGate((g) => ({ ...g, open: false })), []);
  const authLoading = status === "loading";
  const asked = useRef("");
  const requireLogin = useCallback(
    (reason: string) => {
      // เพิ่งเปิดหน้า ยังไม่รู้ว่าเข้าสู่ระบบอยู่ไหม: ให้ทำต่อก่อน ถ้ายังไม่ได้เข้าสู่ระบบ API จะตอบ 401 แล้วค่อยชวน
      asked.current = authLoading ? reason : "";
      if (user || authLoading) return true;
      openGate(reason);
      return false;
    },
    [user, authLoading, openGate],
  );

  /* error กลางจาก API */
  useEffect(
    () =>
      onApiError((e: ClientApiError) => {
        if (e.status === 401) openGate(asked.current);
        else if (e.code === "terms_required") router.push(`/welcome?next=${encodeURIComponent(pathname)}`);
        else toast(e.message);
      }),
    [openGate, router, pathname, toast],
  );

  const patch = useCallback((id: string, v: Partial<PostView>) => setPatches((s) => ({ ...s, [id]: { ...s[id], ...v } })), []);

  const toggleBookmark = useCallback(
    async (p: Pick<PostView, "id" | "bookmarked">) => {
      if (!requireLogin("การบันทึกโพสต์")) return null;
      const cur = patches[p.id]?.bookmarked ?? p.bookmarked;
      patch(p.id, { bookmarked: !cur });
      try {
        const r = await apiFetch<{ bookmarked: boolean }>(`/api/posts/${p.id}/bookmark`, { body: { saved: !cur } });
        patch(p.id, { bookmarked: r.bookmarked });
        toast(r.bookmarked ? "บันทึกไว้แล้ว" : "เอาออกจากรายการที่บันทึกแล้ว");
        return r.bookmarked;
      } catch {
        patch(p.id, { bookmarked: cur });
        return null;
      }
    },
    [requireLogin, patches, patch, toast],
  );

  const rate = useCallback(
    async (id: string, stars: number) => {
      if (!requireLogin("การให้คะแนน")) return null;
      try {
        const r = await apiFetch<{ rating: number; votes: number; myRating: number }>(`/api/posts/${id}/rate`, { body: { stars } });
        patch(id, r);
        toast(`ให้คะแนน ${stars} ดาวแล้ว`);
        void refreshMe();
        return r;
      } catch {
        return null;
      }
    },
    [requireLogin, patch, toast, refreshMe],
  );

  const copyPrompt = useCallback(
    async (p: Pick<PostView, "id" | "body">) => {
      try {
        await navigator.clipboard?.writeText(p.body);
      } catch {
        // เบราว์เซอร์ไม่อนุญาต clipboard → ใช้วิธีสำรอง
        const ta = document.createElement("textarea");
        ta.value = p.body;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand("copy");
        } catch {}
        ta.remove();
      }
      toast(hasPlaceholder(p.body) ? "คัดลอกแล้ว เติมข้อมูลของคุณในช่อง [ ] ก่อนส่งให้ AI" : "คัดลอกแล้ว วางในช่องแชตของ AI ได้เลย");
      try {
        const r = await apiFetch<{ copies: number }>(`/api/posts/${p.id}/copy`, { method: "POST", quiet: true });
        patch(p.id, { copies: r.copies });
      } catch {}
    },
    [toast, patch],
  );

  const addTag = useCallback((t: string) => setTags((x) => (x.includes(t) ? x : [...x, t])), []);
  const removeTag = useCallback((t: string) => setTags((x) => x.filter((y) => y !== t)), []);
  const clearSearch = useCallback(() => {
    setQuery("");
    setTags([]);
    setCat(null);
  }, []);

  const [homeNonce, setHomeNonce] = useState(0);
  const goHome = useCallback(() => {
    setQuery("");
    setTags([]);
    setCat(null);
    setTab("all");
    setSort("popular");
    setPickerOpen(false);
    setHomeNonce((n) => n + 1);
    if (pathname === "/") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      router.refresh();
    }
  }, [pathname, router]);

  const openCompose = useCallback(() => {
    if (requireLogin("การสร้างโพสต์")) router.push("/create");
  }, [requireLogin, router]);

  const value: Ctx = {
    user,
    me,
    refreshMe,
    authLoading,
    requireLogin,
    gate,
    openGate,
    closeGate,
    toggleBookmark,
    rate,
    copyPrompt,
    patches,
    tab,
    setTab,
    cat,
    setCat,
    profession,
    setProfession,
    sort,
    setSort,
    query,
    setQuery,
    tags,
    addTag,
    removeTag,
    clearSearch,
    goHome,
    homeNonce,
    pickerOpen,
    openPicker: () => setPickerOpen(true),
    closePicker: () => setPickerOpen(false),
    openCompose,
    toast,
    toastMsg,
  };

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
