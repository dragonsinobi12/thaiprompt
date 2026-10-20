import type { NextAuthOptions } from "next-auth";
import type { Provider } from "next-auth/providers/index";
import GoogleProvider from "next-auth/providers/google";
import FacebookProvider from "next-auth/providers/facebook";
import LineProvider from "next-auth/providers/line";
import CredentialsProvider from "next-auth/providers/credentials";
import { findUserById, upsertUserFromLogin } from "@/lib/server/users";
import { TERMS_VERSION } from "@/lib/terms";

/**
 * Social login: Google / Facebook / LINE ด้วย NextAuth (JWT session)
 *
 * นโยบายข้อมูลขั้นต่ำ
 * - ขอสิทธิ์เฉพาะโปรไฟล์พื้นฐาน (ไม่ขออีเมลเพิ่มเติมจาก LINE / ไม่ขอสิทธิ์โพสต์ใด ๆ)
 * - ฐานข้อมูลเก็บเพียง HMAC ของ "provider:id" + ชื่อที่แสดง + URL รูปโปรไฟล์
 * - ไม่เก็บอีเมล ไม่เก็บ access token / refresh token ทั้งในฐานข้อมูลและใน cookie
 *
 * "demo" = เข้าสู่ระบบจำลองสำหรับทดสอบ เปิดเมื่อ ENABLE_DEMO_LOGIN=true เท่านั้น
 */
export const demoLoginEnabled = () => process.env.ENABLE_DEMO_LOGIN === "true";

function buildProviders(): Provider[] {
  const providers: Provider[] = [];
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    providers.push(
      GoogleProvider({
        clientId: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        authorization: { params: { scope: "openid profile" } },
      }),
    );
  }
  if (process.env.FACEBOOK_CLIENT_ID && process.env.FACEBOOK_CLIENT_SECRET) {
    providers.push(
      FacebookProvider({
        clientId: process.env.FACEBOOK_CLIENT_ID,
        clientSecret: process.env.FACEBOOK_CLIENT_SECRET,
        authorization: { params: { scope: "public_profile" } },
        userinfo: { params: { fields: "id,name,picture" } },
        profile(p: { id: string; name?: string; picture?: { data?: { url?: string } } }) {
          return { id: p.id, name: p.name ?? null, email: null, image: p.picture?.data?.url ?? null };
        },
      }),
    );
  }
  if (process.env.LINE_CLIENT_ID && process.env.LINE_CLIENT_SECRET) {
    providers.push(
      LineProvider({
        clientId: process.env.LINE_CLIENT_ID,
        clientSecret: process.env.LINE_CLIENT_SECRET,
        authorization: { params: { scope: "openid profile" } },
      }),
    );
  }
  if (demoLoginEnabled()) {
    providers.push(
      CredentialsProvider({
        id: "demo",
        name: "Demo",
        credentials: { name: { label: "ชื่อที่แสดง", type: "text" } },
        async authorize(credentials) {
          const name = String(credentials?.name || "ผู้ใช้ทดสอบ").trim().slice(0, 40) || "ผู้ใช้ทดสอบ";
          return { id: `demo:${name.toLowerCase()}`, name, email: null, image: null };
        },
      }),
    );
  }
  return providers;
}

export const authOptions: NextAuthOptions = {
  providers: buildProviders(),
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  secret: process.env.NEXTAUTH_SECRET ?? (process.env.NODE_ENV !== "production" ? "thaiprompt-dev-secret-change-me" : undefined),
  pages: { signIn: "/login", error: "/login" },
  callbacks: {
    async jwt({ token, account, user }) {
      if (account && user) {
        const dbUser = await upsertUserFromLogin({
          provider: account.provider,
          providerAccountId: account.providerAccountId || String(user.id),
          name: user.name ?? null,
          image: user.image ?? null,
        });
        token.uid = dbUser.id;
        token.provider = account.provider;
      }
      // ไม่เก็บอีเมลหรือข้อมูลที่ไม่จำเป็นไว้ใน cookie
      delete token.email;
      delete token.picture;
      delete token.name;
      return token;
    },
    async session({ session, token }) {
      const u = token.uid ? await findUserById(token.uid) : null;
      if (!u || u.status !== "active") {
        return { ...session, user: undefined } as unknown as typeof session;
      }
      session.user = {
        id: u.id,
        name: u.name,
        image: u.image,
        handle: u.handle,
        role: u.role,
        provider: (token.provider as string | undefined) ?? u.provider,
        needsOnboarding: !u.termsAcceptedAt || u.termsVersion !== TERMS_VERSION,
      };
      return session;
    },
    // อนุญาตเฉพาะ redirect ภายในเว็บเดียวกัน (กัน open redirect)
    async redirect({ url, baseUrl }) {
      if (url.startsWith("/") && !url.startsWith("//")) return `${baseUrl}${url}`;
      try {
        if (new URL(url).origin === baseUrl) return url;
      } catch {}
      return baseUrl;
    },
  },
};
