import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { syncBookmarks } from '@/lib/sync/sync-service'

export async function POST() {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Start sync
    const result = await syncBookmarks(session.user.id)

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Sync failed' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      ...result,
      message: 'Sync completed successfully',
    })
  } catch (error: any) {
    console.error('Sync API error:', error)
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
