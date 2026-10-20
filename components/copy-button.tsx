"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import type { PostView } from "@/lib/data";
import { useApp } from "@/lib/store";

/** ปุ่มคัดลอก — เปลี่ยนเป็นเครื่องหมายถูกชั่วคราวเพื่อยืนยันผล (feedback ชัดเจน) */
export function CopyButton({ post, label = "คัดลอก", ...props }: { post: Pick<PostView, "id" | "body">; label?: string } & ButtonProps) {
  const { copyPrompt } = useApp();
  const [done, setDone] = useState(false);
  return (
    <Button
      {...props}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void copyPrompt(post);
        setDone(true);
        setTimeout(() => setDone(false), 1800);
      }}
    >
      {done ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
      {done ? "คัดลอกแล้ว" : label}
    </Button>
  );
}
