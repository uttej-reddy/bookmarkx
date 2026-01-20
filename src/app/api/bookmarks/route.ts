import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const searchParams = request.nextUrl.searchParams
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const search = searchParams.get('search') || undefined
    const platform = searchParams.get('platform') || undefined // twitter, linkedin, or undefined for all
    const tagId = searchParams.get('tagId') || undefined
    const collectionId = searchParams.get('collectionId') || undefined

    const skip = (page - 1) * limit

    // Build where clause
    const where: any = {
      userId: session.user.id,
    }

    // Add platform filter
    if (platform) {
      where.platform = platform
    }

    // Add search filter
    if (search) {
      where.OR = [
        { tweetText: { contains: search, mode: 'insensitive' } },
        { tweetAuthor: { contains: search, mode: 'insensitive' } },
        { userNotes: { contains: search, mode: 'insensitive' } },
      ]
    }

    // Add tag filter
    if (tagId) {
      where.tags = {
        some: {
          tagId,
        },
      }
    }

    // Add collection filter
    if (collectionId) {
      where.collections = {
        some: {
          collectionId,
        },
      }
    }

    // Get bookmarks with pagination
    const [bookmarks, total] = await Promise.all([
      prisma.bookmark.findMany({
        where,
        include: {
          tags: {
            include: {
              tag: true,
            },
          },
          collections: {
            include: {
              collection: true,
            },
          },
        },
        orderBy: {
          bookmarkedAt: 'desc',
        },
        skip,
        take: limit,
      }),
      prisma.bookmark.count({ where }),
    ])

    // Parse JSON fields
    const parsedBookmarks = bookmarks.map((bookmark) => ({
      ...bookmark,
      mediaUrls: bookmark.mediaUrls ? JSON.parse(bookmark.mediaUrls) : [],
      linkUrls: bookmark.linkUrls ? JSON.parse(bookmark.linkUrls) : [],
      tags: bookmark.tags.map((t) => t.tag),
      collections: bookmark.collections.map((c) => c.collection),
    }))

    return NextResponse.json({
      bookmarks: parsedBookmarks,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    })
  } catch (error: any) {
    console.error('Bookmarks API error:', error)
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
