import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { LinkedInSyncRequest, LinkedInSyncResponse } from '@/types/linkedin'

export async function POST(request: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' } as LinkedInSyncResponse,
        { status: 401 }
      )
    }

    const body: LinkedInSyncRequest = await request.json()

    if (!body.posts || !Array.isArray(body.posts)) {
      return NextResponse.json(
        { error: 'Invalid request body' } as LinkedInSyncResponse,
        { status: 400 }
      )
    }

    let postsAdded = 0
    let postsUpdated = 0

    // Process each LinkedIn post
    for (const post of body.posts) {
      const existing = await prisma.bookmark.findUnique({
        where: {
          userId_platform_tweetId: {
            userId: session.user.id,
            platform: 'linkedin',
            tweetId: post.postId,
          },
        },
      })

      if (existing) {
        // Update existing post
        await prisma.bookmark.update({
          where: { id: existing.id },
          data: {
            tweetText: post.postText,
            tweetAuthor: post.postAuthor,
            tweetUrl: post.postUrl,
            hasMedia: post.hasMedia,
            mediaUrls: JSON.stringify(post.mediaUrls),
            hasLinks: post.hasLinks,
            linkUrls: JSON.stringify(post.linkUrls),
            updatedAt: new Date(),
          },
        })
        postsUpdated++
      } else {
        // Create new post
        await prisma.bookmark.create({
          data: {
            userId: session.user.id,
            platform: 'linkedin',
            tweetId: post.postId,
            tweetText: post.postText,
            tweetAuthor: post.postAuthor,
            tweetAuthorId: post.postAuthorId,
            tweetCreatedAt: new Date(post.postCreatedAt),
            tweetUrl: post.postUrl,
            hasMedia: post.hasMedia,
            mediaUrls: JSON.stringify(post.mediaUrls),
            hasLinks: post.hasLinks,
            linkUrls: JSON.stringify(post.linkUrls),
          },
        })
        postsAdded++
      }
    }

    return NextResponse.json({
      success: true,
      postsAdded,
      postsUpdated,
      total: body.posts.length,
    } as LinkedInSyncResponse)
  } catch (error: any) {
    console.error('LinkedIn sync error:', error)
    return NextResponse.json(
      {
        success: false,
        postsAdded: 0,
        postsUpdated: 0,
        total: 0,
        error: error.message || 'Internal server error',
      } as LinkedInSyncResponse,
      { status: 500 }
    )
  }
}
