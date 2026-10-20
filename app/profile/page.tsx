import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/server/session";

/** /profile → โปรไฟล์ของฉัน */
export default async function ProfileRedirect() {
  const me = await getCurrentUser();
  redirect(me ? `/u/${me.handle}` : "/login?callbackUrl=%2Fprofile");
}
