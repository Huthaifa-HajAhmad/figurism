import NextAuth from "next-auth"
import Google from "next-auth/providers/google"
import { PrismaAdapter } from "@auth/prisma-adapter"
import prisma from "./prisma"

const { DATABASE_URL, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, NODE_ENV } = process.env

/**
 * False when the Google keys or the database are missing. The login page then explains this instead of showing a dead button.
 * The build decides it, because the login, privacy and terms pages are finished then: next.config.ts writes "process.env.HAS_ACCOUNTS"
 * into the program, only where the code names it in full. So nobody can sign in while the privacy page says that there are no accounts.
 * Without a database, NextAuth would give the same person a new id at every sign-in, and their work would seem to be gone.
 */
export const isSignInAvailable = Boolean(process.env.HAS_ACCOUNTS === "true" && DATABASE_URL && GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET)

// This value is public, so it may only sign sessions on a developer's own machine.
// In production NextAuth stops with a clear error when no secret is configured.
const developmentSecret =
  NODE_ENV === "production" ? undefined : "figurism-development-secret-key-32-chars-long"

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || developmentSecret,
  trustHost: true,
  adapter: isSignInAvailable ? PrismaAdapter(prisma) : undefined,
  providers: isSignInAvailable
    ? [Google({ clientId: GOOGLE_CLIENT_ID, clientSecret: GOOGLE_CLIENT_SECRET })]
    : [],
  session: {
    strategy: "jwt"
  },
  callbacks: {
    async jwt({ token, user }) {
      // Somebody can still be signed in from an earlier build with accounts. Null ends that session.
      if (!isSignInAvailable) return null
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
