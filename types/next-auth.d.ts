declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name: string;
      image: string | null;
      handle: string;
      role: "user" | "admin";
      provider: string;
      needsOnboarding: boolean;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    uid?: string;
    provider?: string;
  }
}

export {};
