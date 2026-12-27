import { Button } from "@/components/ui/button";

/** โหลดรายการไม่สำเร็จ: บอกให้รู้และให้ลองใหม่ได้ ไม่ปล่อยให้เข้าใจว่าไม่มีข้อมูล */
export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-2xl border border-dashed border-border py-12 text-center text-muted-foreground">
      <b className="mb-1 block text-base text-foreground">ยังโหลดรายการไม่ได้</b>
      {message}
      <div className="mt-4"><Button size="sm" variant="outline" onClick={onRetry}>ลองใหม่</Button></div>
    </div>
  );
}
