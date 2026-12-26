"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { useApp } from "@/lib/store";
import { suggestFor } from "@/lib/search";
import { SUGGESTED_SEARCHES } from "@/lib/data";
import { cn } from "@/lib/utils";

/** ช่องค้นหา + แนะนำแท็ก (Tab) + ตัวอย่างคำค้นเมื่อช่องว่าง + ลัด ⌘/Ctrl+K */
export function SearchBox() {
  const { query, setQuery, tags, addTag, removeTag } = useApp();
  const router = useRouter();
  const pathname = usePathname();
  const ref = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(query);
  const [focus, setFocus] = useState(false);

  useEffect(() => setValue(query), [query]);
  // พิมพ์ไว้ตั้งแต่หน้ายังโหลดไม่เสร็จ: เก็บคำที่พิมพ์ไว้ ไม่ล้างทิ้งตอนหน้าพร้อมใช้งาน (ต้องอยู่หลัง effect ด้านบน)
  useEffect(() => {
    const typed = ref.current?.value;
    if (typed) setValue(typed.slice(0, 100));
  }, []);
  const suggest = useMemo(() => suggestFor(value, tags), [value, tags]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        ref.current?.focus();
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const goHome = () => (pathname !== "/" ? router.push("/#feed") : document.getElementById("feed")?.scrollIntoView({ behavior: "smooth" }));

  const accept = (t: string) => {
    addTag(t);
    goHome();
    ref.current?.focus();
  };
  const run = (q: string) => {
    setValue(q);
    setQuery(q.trim());
    goHome();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Tab" && suggest.length) {
      e.preventDefault();
      accept(suggest[0]);
    } else if (e.key === "Enter") {
      e.preventDefault();
      run(e.currentTarget.value);
      ref.current?.blur();
    } else if (e.key === "Backspace" && !value && tags.length) {
      removeTag(tags[tags.length - 1]);
    } else if (e.key === "Escape") {
      ref.current?.blur();
    }
  };

  const showSuggest = focus && suggest.length > 0;
  const showExamples = focus && !value && !suggest.length;

  return (
    <div className="relative min-w-0 flex-1">
      <div
        onClick={() => ref.current?.focus()}
        className={cn(
          "glass flex min-h-[42px] flex-wrap items-center gap-2 rounded-full px-4 py-1.5 transition-shadow",
          focus && "border-primary shadow-[0_0_0_3px_hsl(var(--primary)/0.18)]",
        )}
      >
        <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
        {tags.map((t) => (
          <span key={t} className="inline-flex items-center gap-1 rounded-full bg-primary/15 py-0.5 pl-2.5 pr-1 text-[13px] font-semibold text-primary">
            {t}
            <button onClick={() => removeTag(t)} aria-label={`ลบแท็ก ${t}`} className="rounded-full p-0.5 hover:bg-primary/20">
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        <input
          ref={ref}
          value={value}
          onChange={(e) => setValue(e.target.value.slice(0, 100))}
          onKeyDown={onKeyDown}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          placeholder="ค้นหา เช่น สรุปเอกสาร"
          autoComplete="off"
          aria-label="ค้นหา Prompt"
          enterKeyHint="search"
          className="min-w-[90px] flex-1 bg-transparent py-1 text-[16px] outline-none placeholder:text-muted-foreground lg:text-[15px]"
        />
        <kbd className="hidden whitespace-nowrap rounded-md bg-secondary px-1.5 py-0.5 font-sans text-[12px] text-muted-foreground xl:inline">Ctrl K</kbd>
      </div>

      {(showSuggest || showExamples) && (
        <div
          onMouseDown={(e) => e.preventDefault()}
          className="panel absolute inset-x-0 top-full z-[60] mt-2 rounded-2xl p-3"
        >
          {showSuggest ? (
            <>
              <p className="mb-2 text-[13px] text-muted-foreground">
                <span className="lg:hidden">แตะเพื่อกรองด้วยแท็กนี้</span>
                <span className="hidden lg:inline">
                  กด <kbd className="rounded border border-border bg-secondary px-1.5 font-mono">Tab</kbd> เพื่อกรองด้วยแท็กนี้ หรือ{" "}
                  <kbd className="rounded border border-border bg-secondary px-1.5 font-mono">Enter</kbd> ค้นหา
                </span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                {suggest.map((t, i) => (
                  <button
                    key={t}
                    onClick={() => accept(t)}
                    className={cn(
                      "min-h-9 rounded-full border px-3.5 text-[14px]",
                      i === 0 ? "border-primary bg-primary/15 font-semibold text-primary" : "border-border text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <p className="mb-1.5 px-2 text-[13px] text-muted-foreground">ลองค้นหา</p>
              <div role="group" aria-label="คำค้นที่แนะนำ">
                {SUGGESTED_SEARCHES.map((q) => (
                  <button key={q} onClick={() => run(q)} className="flex min-h-10 w-full items-center rounded-lg px-2 text-left text-[15px] hover:bg-secondary">
                    {q}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
