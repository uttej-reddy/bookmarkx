import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'

/**
 * PATCH /api/bookmarks/[bookmarkId] - Update a bookmark (notes, highlights, etc.)
 */
export async function PATCH(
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
    const { userNotes } = body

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

    // Update bookmark
    const updatedBookmark = await prisma.bookmark.update({
      where: { id: bookmarkId },
      data: {
        ...(userNotes !== undefined && { userNotes }),
      },
    })

    return NextResponse.json({ bookmark: updatedBookmark })
  } catch (error: any) {
    console.error('Update bookmark error:', error)
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/bookmarks/[bookmarkId] - Delete a bookmark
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

    // Delete bookmark (cascade deletes tags and collections)
    await prisma.bookmark.delete({
      where: { id: bookmarkId },
    })

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Delete bookmark error:', error)
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
