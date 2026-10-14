export function oneLineSnippet(body: string, max = 64) {
  let s = body.replace(/\n+/g, " ").replace(/\s+/g, " ").trim();
  s = s.split(/[.!?。]\s|\n/)[0];
  if (s.length > max) s = s.slice(0, max).trim() + "…";
  else if (s.length < body.trim().length) s += "…";
  return `“${s}”`;
}
export const diffLabel = (d?: number) => (d === 1 ? "ง่าย" : d === 2 ? "ปานกลาง" : "ยาก");
