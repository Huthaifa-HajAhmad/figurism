import NextAuth from "next-auth"
import Google from "next-auth/providers/google"
import { PrismaAdapter } from "@auth/prisma-adapter"
import prisma from "./prisma"

const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, NODE_ENV } = process.env

/** False when the Google keys are missing. The login page then explains this instead of showing a dead button. */
export const isSignInAvailable = Boolean(GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET)

// This value is public, so it may only sign sessions on a developer's own machine.
// In production NextAuth stops with a clear error when no secret is configured.
const developmentSecret =
  NODE_ENV === "production" ? undefined : "figurism-development-secret-key-32-chars-long"

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || developmentSecret,
  trustHost: true,
  adapter: process.env.DATABASE_URL ? PrismaAdapter(prisma) : undefined,
  providers: isSignInAvailable
    ? [Google({ clientId: GOOGLE_CLIENT_ID, clientSecret: GOOGLE_CLIENT_SECRET })]
    : [],
  session: {
    strategy: "jwt"
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
      }
      return token
    },
    async session({ session, token }) {
      if (session.user && token.id) {
        session.user.id = token.id as string
      }
      return session
    }
  }
})
