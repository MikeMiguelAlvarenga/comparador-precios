import "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: "ADMIN" | "USER";
      email?: string | null;
      name?: string | null;
    };
  }

  interface User {
    role: "ADMIN" | "USER";
  }
}
