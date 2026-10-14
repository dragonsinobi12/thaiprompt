import { cn } from "@/lib/utils";

/** โลโก้ ThaiPrompt — ไฟล์ต้นฉบับอยู่ที่ public/logo.svg (เปลี่ยนเป็นโลโก้จริงได้ที่นี่) */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={cn("h-8 w-8", className)} role="img" aria-label="ThaiPrompt logo">
      <defs>
        <linearGradient id="tp-g" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#3BE494" />
          <stop offset="1" stopColor="#2DD4F0" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="14" fill="#050505" />
      <rect x="1" y="1" width="46" height="46" rx="13" fill="none" stroke="url(#tp-g)" strokeWidth="2" />
      <path d="M15 17l9 7-9 7" fill="none" stroke="url(#tp-g)" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="27" y="29" width="9" height="3.6" rx="1.8" fill="url(#tp-g)" />
      <path d="M35 10l1.3 3.2L39.5 14.5l-3.2 1.3L35 19l-1.3-3.2L30.5 14.5l3.2-1.3z" fill="#3BE494" />
    </svg>
  );
}

export function Logo({
  className,
  textClassName,
  showText = true,
}: {
  className?: string;
  textClassName?: string;
  showText?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      {showText && (
        <span className={cn("font-display text-[21px] font-bold tracking-tight", textClassName)}>
          Thai<em className="text-gradient pr-0.5 italic">Prompt</em>
        </span>
      )}
    </span>
  );
}