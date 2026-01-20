import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'

/**
 * POST /api/bookmarks/[bookmarkId]/tags - Assign a tag to a bookmark
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ bookmarkId: string }> }
) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { bookmarkId } = await params
    const body = await request.json()
    const { tagId } = body

    if (!tagId) {
      return NextResponse.json({ error: 'Tag ID is required' }, { status: 400 })
    }

    // Verify bookmark belongs to user
    const bookmark = await prisma.bookmark.findFirst({
      where: {
        id: bookmarkId,
        userId: session.user.id,
      },
    })

    if (!bookmark) {
      return NextResponse.json({ error: 'Bookmark not found' }, { status: 404 })
    }

    // Verify tag belongs to user
    const tag = await prisma.tag.findFirst({
      where: {
        id: tagId,
        userId: session.user.id,
      },
    })

    if (!tag) {
      return NextResponse.json({ error: 'Tag not found' }, { status: 404 })
    }

    // Check if already tagged
    const existing = await prisma.bookmarkTag.findUnique({
      where: {
        bookmarkId_tagId: {
          bookmarkId: params.bookmarkId,
          tagId,
        },
      },
    })

    if (existing) {
      return NextResponse.json(
        { error: 'Bookmark already has this tag' },
        { status: 409 }
      )
    }

    // Create bookmark-tag relationship
    await prisma.bookmarkTag.create({
      data: {
        bookmarkId,
        tagId,
      },
    })

    return NextResponse.json({ success: true }, { status: 201 })
  } catch (error: any) {
    console.error('Assign tag error:', error)
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/bookmarks/[bookmarkId]/tags/[tagId] - Remove a tag from a bookmark
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ bookmarkId: string }> }
) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { bookmarkId } = await params

    // Get tagId from URL search params
    const { searchParams } = new URL(request.url)
    const tagId = searchParams.get('tagId')

    if (!tagId) {
      return NextResponse.json({ error: 'Tag ID is required' }, { status: 400 })
    }

    // Verify bookmark belongs to user
    const bookmark = await prisma.bookmark.findFirst({
      where: {
        id: bookmarkId,
        userId: session.user.id,
      },
    })

    if (!bookmark) {
      return NextResponse.json({ error: 'Bookmark not found' }, { status: 404 })
    }

    // Delete bookmark-tag relationship
    await prisma.bookmarkTag.delete({
      where: {
        bookmarkId_tagId: {
          bookmarkId,
          tagId,
        },
      },
    })

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Remove tag error:', error)
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
