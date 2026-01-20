"use client"

import { useEffect, useState } from "react"
import { useSession, signOut } from "next-auth/react"
import { useRouter } from "next/navigation"
import BookmarkCard from "@/components/BookmarkCard"
import TagManager from "@/components/TagManager"
import CollectionManager from "@/components/CollectionManager"

interface Bookmark {
  id: string
  platform: string
  tweetId: string
  tweetText: string
  tweetAuthor: string
  tweetUrl: string
  tweetCreatedAt: string
  hasMedia: boolean
  mediaUrls: string[]
  hasLinks: boolean
  linkUrls: string[]
  bookmarkedAt: string
  userNotes: string | null
  tags: any[]
  collections: any[]
}

export default function DashboardPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([])
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [syncMessage, setSyncMessage] = useState("")
  const [search, setSearch] = useState("")
  const [platformFilter, setPlatformFilter] = useState<string>("all")
  const [tagFilter, setTagFilter] = useState<string>("all")
  const [collectionFilter, setCollectionFilter] = useState<string>("all")
  const [showTagManager, setShowTagManager] = useState(false)
  const [showCollectionManager, setShowCollectionManager] = useState(false)
  const [tags, setTags] = useState<any[]>([])
  const [collections, setCollections] = useState<any[]>([])
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login")
    }
  }, [status, router])

  useEffect(() => {
    if (session) {
      fetchBookmarks()
      fetchTags()
      fetchCollections()
    }
  }, [session, platformFilter, tagFilter, collectionFilter])

  const fetchBookmarks = async () => {
    try {
      setLoading(true)
      const platformParam = platformFilter !== "all" ? `&platform=${platformFilter}` : ""
      const tagParam = tagFilter !== "all" ? `&tagId=${tagFilter}` : ""
      const collectionParam = collectionFilter !== "all" ? `&collectionId=${collectionFilter}` : ""
      const response = await fetch(`/api/bookmarks?limit=50${platformParam}${tagParam}${collectionParam}`)
      const data = await response.json()
      setBookmarks(data.bookmarks || [])
    } catch (error) {
      console.error("Error fetching bookmarks:", error)
    } finally {
      setLoading(false)
    }
  }

  const fetchTags = async () => {
    try {
      const response = await fetch("/api/tags")
      const data = await response.json()
      setTags(data.tags || [])
    } catch (error) {
      console.error("Error fetching tags:", error)
    }
  }

  const fetchCollections = async () => {
    try {
      const response = await fetch("/api/collections")
      const data = await response.json()
      setCollections(data.collections || [])
    } catch (error) {
      console.error("Error fetching collections:", error)
    }
  }

  const handleSync = async () => {
    try {
      setSyncing(true)
      setSyncMessage("Syncing bookmarks...")
      const response = await fetch("/api/bookmarks/sync", {
        method: "POST",
      })
      const data = await response.json()

      if (data.success) {
        setSyncMessage(
          `Sync completed! Found ${data.bookmarksFound} bookmarks (${data.bookmarksNew} new, ${data.bookmarksUpdated} updated)`
        )
        fetchBookmarks()
      } else {
        setSyncMessage(`Sync failed: ${data.error}`)
      }
    } catch (error: any) {
      setSyncMessage(`Sync error: ${error.message}`)
    } finally {
      setSyncing(false)
      setTimeout(() => setSyncMessage(""), 5000)
    }
  }

  const filteredBookmarks = bookmarks.filter((b) =>
    b.tweetText.toLowerCase().includes(search.toLowerCase()) ||
    b.tweetAuthor.toLowerCase().includes(search.toLowerCase())
  )

  const totalCount = bookmarks.length
  const twitterCount = bookmarks.filter(b => b.platform === "twitter").length
  const linkedinCount = bookmarks.filter(b => b.platform === "linkedin").length
  const untaggedCount = bookmarks.filter(b => b.tags.length === 0).length

  if (status === "loading" || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950">
        <div className="text-lg text-gray-300">Loading...</div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen bg-slate-950 text-gray-100">
      {/* Sidebar */}
      <aside className={`flex-shrink-0 border-r border-slate-800 bg-slate-900 transition-all duration-300 ${sidebarCollapsed ? 'w-16' : 'w-64'}`}>
        <div className="flex h-full flex-col">
          {/* Logo */}
          <div className="border-b border-slate-800 p-4">
            {!sidebarCollapsed && (
              <h1 className="text-xl font-bold bg-gradient-to-r from-teal-400 to-emerald-400 bg-clip-text text-transparent">
                BookmarkX
              </h1>
            )}
          </div>

          {/* Sidebar Content */}
          <div className="flex-1 overflow-y-auto p-4">
            {!sidebarCollapsed && (
              <>
                {/* All Bookmarks */}
                <div className="mb-6">
                  <button
                    onClick={() => {
                      setPlatformFilter("all")
                      setTagFilter("all")
                      setCollectionFilter("all")
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      platformFilter === "all" && tagFilter === "all" && collectionFilter === "all"
                        ? "bg-teal-500/20 text-teal-300"
                        : "text-gray-400 hover:bg-slate-800 hover:text-gray-200"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
                      </svg>
                      All Bookmarks
                    </span>
                    <span className="text-xs text-gray-500">{totalCount}</span>
                  </button>

                  <button
                    onClick={() => {
                      setTagFilter("all")
                      setCollectionFilter("all")
                      const hasUntagged = bookmarks.some(b => b.tags.length === 0)
                      if (hasUntagged) {
                        // Filter to show only untagged
                        setPlatformFilter("all")
                      }
                    }}
                    className="mt-1 flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-gray-400 transition-colors hover:bg-slate-800 hover:text-gray-200"
                  >
                    <span className="flex items-center gap-2">
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                      </svg>
                      Untagged
                    </span>
                    <span className="text-xs text-gray-500">{untaggedCount}</span>
                  </button>
                </div>

                {/* Filters */}
                <div className="mb-6">
                  <h3 className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Filters
                  </h3>
                  <button
                    onClick={() => setPlatformFilter(platformFilter === "twitter" ? "all" : "twitter")}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      platformFilter === "twitter"
                        ? "bg-blue-600/20 text-blue-300"
                        : "text-gray-400 hover:bg-gray-800 hover:text-gray-200"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                      </svg>
                      Twitter
                    </span>
                    <span className="text-xs text-gray-500">{twitterCount}</span>
                  </button>

                  <button
                    onClick={() => setPlatformFilter(platformFilter === "linkedin" ? "all" : "linkedin")}
                    className={`mt-1 flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      platformFilter === "linkedin"
                        ? "bg-blue-600/20 text-blue-300"
                        : "text-gray-400 hover:bg-gray-800 hover:text-gray-200"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M20.5 2h-17A1.5 1.5 0 002 3.5v17A1.5 1.5 0 003.5 22h17a1.5 1.5 0 001.5-1.5v-17A1.5 1.5 0 0020.5 2zM8 19H5v-9h3zM6.5 8.25A1.75 1.75 0 118.3 6.5a1.78 1.78 0 01-1.8 1.75zM19 19h-3v-4.74c0-1.42-.6-1.93-1.38-1.93A1.74 1.74 0 0013 14.19a.66.66 0 000 .14V19h-3v-9h2.9v1.3a3.11 3.11 0 012.7-1.4c1.55 0 3.36.86 3.36 3.66z" />
                      </svg>
                      LinkedIn
                    </span>
                    <span className="text-xs text-gray-500">{linkedinCount}</span>
                  </button>
                </div>

                {/* Collections */}
                <div className="mb-6">
                  <div className="mb-2 flex items-center justify-between px-3">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                      Collections
                    </h3>
                    <button
                      onClick={() => setShowCollectionManager(true)}
                      className="text-teal-400 hover:text-teal-300"
                    >
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                    </button>
                  </div>
                  {collections.length === 0 ? (
                    <p className="px-3 text-xs text-gray-500">No collections yet</p>
                  ) : (
                    collections.map((collection) => (
                      <button
                        key={collection.id}
                        onClick={() => setCollectionFilter(collectionFilter === collection.id ? "all" : collection.id)}
                        className={`mt-1 flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                          collectionFilter === collection.id
                            ? "bg-teal-500/20 text-teal-300"
                            : "text-gray-400 hover:bg-slate-800 hover:text-gray-200"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <div
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: collection.color || "#8b5cf6" }}
                          />
                          {collection.name}
                        </span>
                        <span className="text-xs text-gray-500">
                          {bookmarks.filter(b => b.collections.some(c => c.id === collection.id)).length}
                        </span>
                      </button>
                    ))
                  )}
                </div>

                {/* Tags */}
                <div>
                  <div className="mb-2 flex items-center justify-between px-3">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                      Tags
                    </h3>
                    <button
                      onClick={() => setShowTagManager(true)}
                      className="text-teal-400 hover:text-teal-300"
                    >
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                    </button>
                  </div>
                  {tags.length === 0 ? (
                    <p className="px-3 text-xs text-gray-500">No tags yet</p>
                  ) : (
                    tags.map((tag) => (
                      <button
                        key={tag.id}
                        onClick={() => setTagFilter(tagFilter === tag.id ? "all" : tag.id)}
                        className={`mt-1 flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                          tagFilter === tag.id
                            ? "bg-teal-500/20 text-teal-300"
                            : "text-gray-400 hover:bg-slate-800 hover:text-gray-200"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span className="text-xs">#</span>
                          {tag.name}
                        </span>
                        <span className="text-xs text-gray-500">
                          {bookmarks.filter(b => b.tags.some(t => t.id === tag.id)).length}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </>
            )}
          </div>

          {/* Bottom Actions */}
          <div className="border-t border-slate-800 p-4">
            {!sidebarCollapsed && (
              <>
                <button
                  onClick={handleSync}
                  disabled={syncing}
                  className="mb-2 w-full rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-700 disabled:bg-slate-700"
                >
                  {syncing ? "Syncing..." : "Sync Bookmarks"}
                </button>
                <button
                  onClick={() => signOut({ callbackUrl: "/" })}
                  className="w-full rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-gray-400 transition-colors hover:bg-slate-800 hover:text-gray-200"
                >
                  Sign Out
                </button>
              </>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col">
        {/* Top Bar */}
        <header className="border-b border-slate-800 bg-slate-900 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <h2 className="text-lg font-semibold text-gray-200">
                {collectionFilter !== "all"
                  ? collections.find(c => c.id === collectionFilter)?.name
                  : tagFilter !== "all"
                  ? `#${tags.find(t => t.id === tagFilter)?.name}`
                  : platformFilter === "twitter"
                  ? "Twitter Bookmarks"
                  : platformFilter === "linkedin"
                  ? "LinkedIn Bookmarks"
                  : "All Bookmarks"}
              </h2>
            </div>
            <div className="flex items-center gap-4">
              <input
                type="text"
                placeholder="Search bookmarks..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-64 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-gray-200 placeholder-gray-500 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
              />
            </div>
          </div>

          {/* Sync Message */}
          {syncMessage && (
            <div className="mt-4 rounded-lg bg-teal-500/20 border border-teal-500/30 p-3 text-sm text-teal-300">
              {syncMessage}
            </div>
          )}
        </header>

        {/* Bookmarks Grid */}
        <main className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex h-64 items-center justify-center">
              <div className="text-gray-400">Loading bookmarks...</div>
            </div>
          ) : filteredBookmarks.length === 0 ? (
            <div className="flex h-64 items-center justify-center">
              <div className="text-center">
                <h3 className="text-lg font-semibold text-gray-300">
                  {bookmarks.length === 0 ? "No bookmarks yet" : "No matching bookmarks"}
                </h3>
                <p className="mt-2 text-sm text-gray-500">
                  {bookmarks.length === 0
                    ? "Click 'Sync Bookmarks' for Twitter or use the browser extension for LinkedIn"
                    : "Try a different search term or filter"}
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-4 text-sm text-gray-500">
                {filteredBookmarks.length} bookmark{filteredBookmarks.length !== 1 ? 's' : ''}
              </div>
              <div className="grid gap-4 grid-cols-1 lg:grid-cols-2 xl:grid-cols-3">
                {filteredBookmarks.map((bookmark) => (
                  <BookmarkCard
                    key={bookmark.id}
                    bookmark={bookmark}
                    onRefresh={fetchBookmarks}
                  />
                ))}
              </div>
            </>
          )}
        </main>
      </div>

      {/* Tag Manager Modal */}
      {showTagManager && (
        <TagManager
          onClose={() => setShowTagManager(false)}
          onTagsChange={() => {
            fetchTags()
            fetchBookmarks()
          }}
        />
      )}

      {/* Collection Manager Modal */}
      {showCollectionManager && (
        <CollectionManager
          onClose={() => setShowCollectionManager(false)}
          onCollectionsChange={() => {
            fetchCollections()
            fetchBookmarks()
          }}
        />
      )}
    </div>
  )
}
