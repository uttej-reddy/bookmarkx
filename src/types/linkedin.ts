export interface LinkedInPost {
  postId: string
  postText: string
  postAuthor: string
  postAuthorId: string
  postUrl: string
  postCreatedAt: Date
  hasMedia: boolean
  mediaUrls: string[]
  hasLinks: boolean
  linkUrls: string[]
}

export interface LinkedInSyncRequest {
  posts: LinkedInPost[]
}

export interface LinkedInSyncResponse {
  success: boolean
  postsAdded: number
  postsUpdated: number
  total: number
  error?: string
}
