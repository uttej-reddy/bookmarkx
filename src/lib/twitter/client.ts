import { TwitterApi } from 'twitter-api-v2'
import { prisma } from '@/lib/db'
import { TwitterBookmarksResponse, ParsedBookmark } from './types'

export class TwitterClient {
  private client: TwitterApi

  constructor(accessToken: string) {
    this.client = new TwitterApi(accessToken)
  }

  /**
   * Fetch bookmarks for the authenticated user
   */
  async getBookmarks(params: {
    userId: string
    maxResults?: number
    paginationToken?: string
  }): Promise<TwitterBookmarksResponse> {
    try {
      const response = await this.client.v2.bookmarks({
        max_results: params.maxResults || 100,
        pagination_token: params.paginationToken,
        expansions: ['author_id', 'attachments.media_keys'],
        'tweet.fields': ['created_at', 'entities', 'public_metrics'],
        'user.fields': ['username', 'name', 'profile_image_url'],
        'media.fields': ['url', 'preview_image_url', 'type']
      })

      return response as unknown as TwitterBookmarksResponse
    } catch (error: any) {
      console.error('Error fetching bookmarks:', error)
      throw new Error(`Failed to fetch bookmarks: ${error.message}`)
    }
  }

  /**
   * Parse Twitter API response into our bookmark format
   */
  static parseBookmark(
    tweet: any,
    users: any[] = [],
    media: any[] = []
  ): ParsedBookmark {
    const author = users.find((u) => u.id === tweet.author_id)
    const tweetMedia = tweet.attachments?.media_keys
      ? media.filter((m) => tweet.attachments.media_keys.includes(m.media_key))
      : []

    const mediaUrls = tweetMedia
      .map((m) => m.url || m.preview_image_url)
      .filter(Boolean)

    const linkUrls = tweet.entities?.urls?.map((u: any) => u.expanded_url) || []

    return {
      tweetId: tweet.id,
      tweetText: tweet.text,
      tweetAuthor: author?.name || 'Unknown',
      tweetAuthorId: tweet.author_id,
      tweetCreatedAt: new Date(tweet.created_at),
      tweetUrl: `https://twitter.com/i/web/status/${tweet.id}`,
      hasMedia: mediaUrls.length > 0,
      mediaUrls,
      hasLinks: linkUrls.length > 0,
      linkUrls,
    }
  }
}

/**
 * Get Twitter client for a user
 */
export async function getTwitterClient(userId: string): Promise<TwitterClient | null> {
  const account = await prisma.account.findFirst({
    where: {
      userId,
      provider: 'twitter',
    },
  })

  if (!account?.access_token) {
    return null
  }

  return new TwitterClient(account.access_token)
}
