import { prisma } from '@/lib/db'
import { getTwitterClient, TwitterClient } from '@/lib/twitter/client'
import { ParsedBookmark } from '@/lib/twitter/types'

export interface SyncResult {
  success: boolean
  bookmarksFound: number
  bookmarksNew: number
  bookmarksUpdated: number
  error?: string
}

/**
 * Rate limiter for Twitter API
 */
class RateLimiter {
  private lastRequest: number = 0
  private requestCount: number = 0
  private windowStart: number = Date.now()

  async wait() {
    // Twitter API: 180 requests per 15 minutes
    const REQUESTS_PER_WINDOW = 180
    const WINDOW_MS = 15 * 60 * 1000 // 15 minutes
    const MIN_DELAY_MS = 500 // Minimum delay between requests

    // Reset window if needed
    if (Date.now() - this.windowStart > WINDOW_MS) {
      this.windowStart = Date.now()
      this.requestCount = 0
    }

    // Check if we've hit the rate limit
    if (this.requestCount >= REQUESTS_PER_WINDOW) {
      const waitTime = WINDOW_MS - (Date.now() - this.windowStart)
      if (waitTime > 0) {
        console.log(`Rate limit reached. Waiting ${waitTime}ms`)
        await new Promise((resolve) => setTimeout(resolve, waitTime))
        this.windowStart = Date.now()
        this.requestCount = 0
      }
    }

    // Ensure minimum delay between requests
    const timeSinceLastRequest = Date.now() - this.lastRequest
    if (timeSinceLastRequest < MIN_DELAY_MS) {
      await new Promise((resolve) =>
        setTimeout(resolve, MIN_DELAY_MS - timeSinceLastRequest)
      )
    }

    this.lastRequest = Date.now()
    this.requestCount++
  }
}

const rateLimiter = new RateLimiter()

/**
 * Sync bookmarks for a user
 */
export async function syncBookmarks(userId: string): Promise<SyncResult> {
  console.log(`Starting bookmark sync for user ${userId}`)

  // Create sync job
  const syncJob = await prisma.syncJob.create({
    data: {
      userId,
      status: 'running',
    },
  })

  try {
    // Get Twitter client
    const client = await getTwitterClient(userId)
    if (!client) {
      throw new Error('No Twitter account connected')
    }

    // Get user's last sync time
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { lastSyncAt: true, twitterId: true },
    })

    if (!user?.twitterId) {
      throw new Error('User Twitter ID not found')
    }

    const lastSyncAt = user.lastSyncAt || new Date(0)
    const allBookmarks: ParsedBookmark[] = []
    let paginationToken: string | undefined
    let hasMore = true
    let pageCount = 0

    console.log(`Last sync at: ${lastSyncAt.toISOString()}`)

    // Fetch bookmarks with pagination
    while (hasMore && pageCount < 8) {
      // Max 800 bookmarks (8 pages * 100)
      pageCount++
      console.log(`Fetching page ${pageCount}`)

      // Wait for rate limiter
      await rateLimiter.wait()

      // Fetch bookmarks
      const response = await client.getBookmarks({
        userId: user.twitterId,
        maxResults: 100,
        paginationToken,
      })

      if (!response.data || response.data.length === 0) {
        console.log('No more bookmarks found')
        hasMore = false
        break
      }

      // Parse bookmarks
      const parsedBookmarks = response.data.map((tweet) =>
        TwitterClient.parseBookmark(
          tweet,
          response.includes?.users || [],
          response.includes?.media || []
        )
      )

      // Check if we've reached previously synced bookmarks
      const oldestInBatch = parsedBookmarks[parsedBookmarks.length - 1]
      if (oldestInBatch.tweetCreatedAt <= lastSyncAt) {
        // Filter out bookmarks we've already synced
        const newBookmarks = parsedBookmarks.filter(
          (b) => b.tweetCreatedAt > lastSyncAt
        )
        allBookmarks.push(...newBookmarks)
        console.log(
          `Reached previously synced bookmarks. Found ${newBookmarks.length} new in this batch.`
        )
        hasMore = false
      } else {
        allBookmarks.push(...parsedBookmarks)
      }

      // Check for next page
      if (response.meta.next_token) {
        paginationToken = response.meta.next_token
      } else {
        hasMore = false
      }
    }

    console.log(`Fetched ${allBookmarks.length} bookmarks`)

    // Store bookmarks in database
    let newCount = 0
    let updatedCount = 0

    for (const bookmark of allBookmarks) {
      const existing = await prisma.bookmark.findUnique({
        where: {
          userId_tweetId: {
            userId,
            tweetId: bookmark.tweetId,
          },
        },
      })

      if (existing) {
        // Update existing bookmark
        await prisma.bookmark.update({
          where: { id: existing.id },
          data: {
            tweetText: bookmark.tweetText,
            tweetAuthor: bookmark.tweetAuthor,
            hasMedia: bookmark.hasMedia,
            mediaUrls: JSON.stringify(bookmark.mediaUrls),
            hasLinks: bookmark.hasLinks,
            linkUrls: JSON.stringify(bookmark.linkUrls),
          },
        })
        updatedCount++
      } else {
        // Create new bookmark
        await prisma.bookmark.create({
          data: {
            userId,
            tweetId: bookmark.tweetId,
            tweetText: bookmark.tweetText,
            tweetAuthor: bookmark.tweetAuthor,
            tweetAuthorId: bookmark.tweetAuthorId,
            tweetCreatedAt: bookmark.tweetCreatedAt,
            tweetUrl: bookmark.tweetUrl,
            hasMedia: bookmark.hasMedia,
            mediaUrls: JSON.stringify(bookmark.mediaUrls),
            hasLinks: bookmark.hasLinks,
            linkUrls: JSON.stringify(bookmark.linkUrls),
          },
        })
        newCount++
      }
    }

    // Update user's last sync time
    await prisma.user.update({
      where: { id: userId },
      data: { lastSyncAt: new Date() },
    })

    // Update sync job
    await prisma.syncJob.update({
      where: { id: syncJob.id },
      data: {
        status: 'completed',
        bookmarksFound: allBookmarks.length,
        bookmarksNew: newCount,
        bookmarksUpdated: updatedCount,
        completedAt: new Date(),
      },
    })

    console.log(
      `Sync completed: ${newCount} new, ${updatedCount} updated, ${allBookmarks.length} total`
    )

    return {
      success: true,
      bookmarksFound: allBookmarks.length,
      bookmarksNew: newCount,
      bookmarksUpdated: updatedCount,
    }
  } catch (error: any) {
    console.error('Sync error:', error)

    // Update sync job with error
    await prisma.syncJob.update({
      where: { id: syncJob.id },
      data: {
        status: 'failed',
        errorMessage: error.message,
        completedAt: new Date(),
      },
    })

    return {
      success: false,
      bookmarksFound: 0,
      bookmarksNew: 0,
      bookmarksUpdated: 0,
      error: error.message,
    }
  }
}
