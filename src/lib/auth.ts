import NextAuth from "next-auth"
import { PrismaAdapter } from "@auth/prisma-adapter"
import Twitter from "next-auth/providers/twitter"
import { prisma } from "./db"

export const { handlers, signIn, signOut, auth } = NextAuth({
  adapter: PrismaAdapter(prisma),
  basePath: '/api/auth',
  trustHost: true,
  providers: [
    Twitter({
      clientId: process.env.AUTH_TWITTER_ID!,
      clientSecret: process.env.AUTH_TWITTER_SECRET!,
      version: "2.0",
      authorization: {
        params: {
          scope: "users.read tweet.read bookmark.read offline.access",
        },
      },
    }),
  ],
  events: {
    async linkAccount({ user, account, profile }) {
      if (account.provider === "twitter" && profile) {
        // Update user with Twitter info after account is linked
        await prisma.user.update({
          where: { id: user.id },
          data: {
            twitterId: account.providerAccountId,
            twitterHandle: (profile as any).data?.username || profile.username,
          },
        })
      }
    },
  },
  callbacks: {
    async session({ session, user }) {
      if (session.user) {
        session.user.id = user.id
        // Fetch additional user data
        const dbUser = await prisma.user.findUnique({
          where: { id: user.id },
          select: {
            twitterId: true,
            twitterHandle: true,
            syncEnabled: true,
            autoTag: true,
            lastSyncAt: true,
          },
        })
        if (dbUser) {
          session.user.twitterId = dbUser.twitterId
          session.user.twitterHandle = dbUser.twitterHandle
          session.user.syncEnabled = dbUser.syncEnabled
          session.user.autoTag = dbUser.autoTag
          session.user.lastSyncAt = dbUser.lastSyncAt
        }
      }
      return session
    },
  },
  pages: {
    signIn: '/login',
    error: '/login',
  },
  session: {
    strategy: "database",
  },
  debug: process.env.NODE_ENV === 'development',
})
