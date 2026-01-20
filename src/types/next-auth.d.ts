import "next-auth"

declare module "next-auth" {
  interface Session {
    user: {
      id: string
      name?: string | null
      email?: string | null
      image?: string | null
      twitterId?: string | null
      twitterHandle?: string | null
      syncEnabled?: boolean
      autoTag?: boolean
      lastSyncAt?: Date | null
    }
  }

  interface User {
    twitterId?: string | null
    twitterHandle?: string | null
    syncEnabled?: boolean
    autoTag?: boolean
    lastSyncAt?: Date | null
  }
}
