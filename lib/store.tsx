"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useSession } from "next-auth/react";
import { POSTS, type Post, type PostComment, type PostType } from "./data";

export type Tab = "all" | PostType;
export type Sort = "popular" | "rating";

interface Persisted {
  bookmarks: string[];
  ratings: Record<string, number>;
  copies: Record<string, number>;
  comments: Record<string, PostComment[]>;
  mine: Post[];
  solved: number;
  railOpen: boolean;
}

const EMPTY: Persisted = {
  bookmarks: ["p2"],
  ratings: {},
  copies: {},
  comments: {},
  mine: [],
  solved: 0,
  railOpen: false,
};
const KEY = "tp_v2";

export interface NewPost {
  type: "prompt" | "extension";
  title: string;
  body: string;
  cat: string;
  ai: string;
  pros?: string[];
  steps?: string[];
  difficulty?: number;
}

interface Ctx {
  /* auth */
  user: { id: string; name: string; email: string; image: string | null; provider: string } | null;
  authLoading: boolean;
  requireLogin: (reason: string) => boolean;
  gate: { open: boolean; reason: string };
  openGate: (reason?: string) => void;
  closeGate: () => void;
  /* data */
  posts: Post[];
  getPost: (id: string) => Post | undefined;
  toggleBookmark: (id: string) => void;
  rate: (id: string, n: number) => void;
  myRating: (id: string) => number;
  copyPrompt: (id: string) => void;
  addComment: (id: string, text: string) => void;
  createPost: (p: NewPost) => string | null;
  solved: number;
  incSolved: () => void;
  /* feed filters */
  tab: Tab;
  setTab: (t: Tab) => void;
  cat: string | null;
  setCat: (c: string | null) => void;
  sort: Sort;
  setSort: (s: Sort) => void;
  query: string;
  setQuery: (q: string) => void;
  tags: string[];
  addTag: (t: string) => void;
  removeTag: (t: string) => void;
  clearSearch: () => void;
  /* ui */
  composeOpen: boolean;
  openCompose: () => void;
  closeCompose: () => void;
  railOpen: boolean;
  toggleRail: () => void;
  toast: (msg: string) => void;
  toastMsg: string | null;
}

const AppCtx = createContext<Ctx | null>(null);

export function useApp() {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useApp must be used inside <AppProvider>");
  return c;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession();
  const [p, setP] = useState<Persisted>(EMPTY);
  const hydrated = useRef(false);

  const [tab, setTab] = useState<Tab>("all");
  const [cat, setCat] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>("popular");
  const [query, setQuery] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [gate, setGate] = useState({ open: false, reason: "" });
  const [composeOpen, setComposeOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>();

  /* โหลด/บันทึก localStorage (ห่อ try/catch เสมอ) */
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setP({ ...EMPTY, ...JSON.parse(raw) });
    } catch {}
    hydrated.current = true;
  }, []);
  useEffect(() => {
    if (!hydrated.current) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(p));
    } catch {}
  }, [p]);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(null), 2400);
  }, []);

  const user = useMemo(() => {
    const u = session?.user;
    if (!u) return null;
    return {
      id: u.id,
      name: u.name || u.email?.split("@")[0] || "ผู้ใช้",
      email: u.email || "",
      image: u.image ?? null,
      provider: u.provider,
    };
  }, [session]);

  const openGate = useCallback((reason = "") => setGate({ open: true, reason }), []);
  const closeGate = useCallback(() => setGate((g) => ({ ...g, open: false })), []);
  const requireLogin = useCallback(
    (reason: string) => {
      if (user) return true;
      openGate(reason);
      return false;
    },
    [user, openGate],
  );

  /* รวมข้อมูลจำลอง + สิ่งที่ผู้ใช้ทำในเครื่อง */
  const posts = useMemo<Post[]>(() => {
    const decorate = (b: Post): Post => {
      const my = p.ratings[b.id];
      let rating = b.rating;
      let votes = b.votes;
      if (my) {
        rating = (b.rating * b.votes + my) / (b.votes + 1);
        votes = b.votes + 1;
      }
      return {
        ...b,
        rating,
        votes,
        copies: b.copies + (p.copies[b.id] ?? 0),
        bookmarked: p.bookmarks.includes(b.id),
        comments: [...(p.comments[b.id] ?? []), ...b.comments],
      };
    };
    return [...p.mine, ...POSTS].map(decorate);
  }, [p]);

  const getPost = useCallback((id: string) => posts.find((x) => x.id === id), [posts]);

  const toggleBookmark = useCallback(
    (id: string) => {
      if (!requireLogin("การบันทึกโพสต์")) return;
      const has = p.bookmarks.includes(id);
      setP((s) => ({
        ...s,
        bookmarks: has ? s.bookmarks.filter((x) => x !== id) : [...s.bookmarks, id],
      }));
      toast(has ? "นำออกจากรายการบันทึก" : "บันทึกไว้แล้ว");
    },
    [p.bookmarks, requireLogin, toast],
  );

  const rate = useCallback(
    (id: string, n: number) => {
      if (!requireLogin("การให้คะแนน")) return;
      setP((s) => ({ ...s, ratings: { ...s.ratings, [id]: n } }));
      toast(`ให้คะแนน ${n} ดาวแล้ว`);
    },
    [requireLogin, toast],
  );

  const copyPrompt = useCallback(
    (id: string) => {
      const post = posts.find((x) => x.id === id);
      if (!post) return;
      try {
        void navigator.clipboard?.writeText(post.body);
      } catch {}
      setP((s) => ({ ...s, copies: { ...s.copies, [id]: (s.copies[id] ?? 0) + 1 } }));
      toast("คัดลอกแล้ว — วางในช่องแชตของ AI แล้วกด Enter ได้เลย");
    },
    [posts, toast],
  );

  const addComment = useCallback(
    (id: string, text: string) => {
      if (!requireLogin("การแสดงความคิดเห็น")) return;
      const t = text.trim();
      if (!t || !user) return;
      setP((s) => ({
        ...s,
        comments: {
          ...s.comments,
          [id]: [{ who: user.name, at: "เมื่อสักครู่", text: t }, ...(s.comments[id] ?? [])],
        },
      }));
      toast("เพิ่มความคิดเห็นแล้ว");
    },
    [requireLogin, user, toast],
  );

  const createPost = useCallback(
    (np: NewPost) => {
      if (!user) return null;
      const id = `n${Date.now()}`;
      const post: Post = {
        id,
        type: np.type,
        title: np.title,
        body: np.body,
        author: { name: user.name, handle: user.id, badge: null },
        cat: np.cat,
        ai: np.ai,
        date: "เมื่อสักครู่",
        rating: 0,
        votes: 0,
        copies: 0,
        bookmarked: false,
        comments: [],
        mine: true,
        ...(np.type === "extension"
          ? { pros: np.pros ?? [], cons: [], steps: np.steps ?? [], difficulty: np.difficulty ?? 1, link: "#" }
          : {}),
      };
      setP((s) => ({ ...s, mine: [post, ...s.mine] }));
      toast("เผยแพร่โพสต์แล้ว");
      return id;
    },
    [user, toast],
  );

  const addTag = useCallback((t: string) => setTags((x) => (x.includes(t) ? x : [...x, t])), []);
  const removeTag = useCallback((t: string) => setTags((x) => x.filter((y) => y !== t)), []);
  const clearSearch = useCallback(() => {
    setQuery("");
    setTags([]);
    setCat(null);
  }, []);

  const value: Ctx = {
    user,
    authLoading: status === "loading",
    requireLogin,
    gate,
    openGate,
    closeGate,
    posts,
    getPost,
    toggleBookmark,
    rate,
    myRating: (id) => p.ratings[id] ?? 0,
    copyPrompt,
    addComment,
    createPost,
    solved: p.solved,
    incSolved: () => setP((s) => ({ ...s, solved: s.solved + 1 })),
    tab,
    setTab,
    cat,
    setCat,
    sort,
    setSort,
    query,
    setQuery,
    tags,
    addTag,
    removeTag,
    clearSearch,
    composeOpen,
    openCompose: () => {
      if (requireLogin("การสร้างโพสต์")) setComposeOpen(true);
    },
    closeCompose: () => setComposeOpen(false),
    railOpen: p.railOpen,
    toggleRail: () => setP((s) => ({ ...s, railOpen: !s.railOpen })),
    toast,
    toastMsg,
  };

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
