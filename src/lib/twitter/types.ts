export interface TwitterUser {
  id: string
  name: string
  username: string
  profile_image_url?: string
}

export interface TwitterMedia {
  media_key: string
  type: "photo" | "video" | "animated_gif"
  url?: string
  preview_image_url?: string
}

export interface TwitterEntity {
  urls?: Array<{
    url: string
    expanded_url: string
    display_url: string
  }>
}

export interface TwitterTweet {
  id: string
  text: string
  author_id: string
  created_at: string
  entities?: TwitterEntity
  attachments?: {
    media_keys: string[]
  }
}

export interface TwitterBookmarksResponse {
  data?: TwitterTweet[]
  includes?: {
    users?: TwitterUser[]
    media?: TwitterMedia[]
  }
  meta: {
    result_count: number
    next_token?: string
  }
}

export interface ParsedBookmark {
  tweetId: string
  tweetText: string
  tweetAuthor: string
  tweetAuthorId: string
  tweetCreatedAt: Date
  tweetUrl: string
  hasMedia: boolean
  mediaUrls: string[]
  hasLinks: boolean
  linkUrls: string[]
}
