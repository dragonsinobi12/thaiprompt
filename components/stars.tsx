import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function Stars({ rating, className }: { rating: number; className?: string }) {
  const r = Math.round(rating);
  return (
    <span className={cn("inline-flex gap-0.5 text-gold", className)} aria-label={`${r} จาก 5 ดาว`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={cn("h-3.5 w-3.5", n <= r ? "fill-current" : "opacity-40")} />
      ))}
    </span>
  );
}
