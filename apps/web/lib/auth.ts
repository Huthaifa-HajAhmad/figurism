import NextAuth from "next-auth"
import Google from "next-auth/providers/google"
import { PrismaAdapter } from "@auth/prisma-adapter"
import prisma from "./prisma"

const providers = [];

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  providers.push(
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    })
  );
} else {
  // Development dummy provider when Google OAuth credentials are not yet configured
  providers.push(
    Google({
      clientId: "dev-client-id",
      clientSecret: "dev-client-secret",
    })
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || "figurism-development-secret-key-32-chars-long",
  trustHost: true,
  adapter: process.env.DATABASE_URL ? PrismaAdapter(prisma) : undefined,
  providers,
  session: {
    strategy: "jwt"
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const protectedRoutes = ['/dashboard', '/settings', '/account'];
      const isProtectedRoute = protectedRoutes.some(route => nextUrl.pathname.startsWith(route));
      if (isProtectedRoute) {
        return isLoggedIn;
      }
      return true; // Allow guest access to /, /upload, /templates, /editor
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        // @ts-ignore
        token.tier = user.tier
      }
      return token
    },
    async session({ session, token }) {
      if (session.user && token.id) {
        session.user.id = token.id as string
        // @ts-ignore
        session.user.tier = token.tier as string
      }
      return session
    }
  }
})
