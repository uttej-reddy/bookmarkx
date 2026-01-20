"use client"

import { useState } from "react"
import TagSelector from "./TagSelector"
import NotesSection from "./NotesSection"
import CollectionSelector from "./CollectionSelector"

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

interface BookmarkCardProps {
  bookmark: Bookmark
  onRefresh: () => void
}

export default function BookmarkCard({ bookmark, onRefresh }: BookmarkCardProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [currentNotes, setCurrentNotes] = useState(bookmark.userNotes)

  const handleRemoveTag = async (tagId: string) => {
    try {
      const response = await fetch(`/api/bookmarks/${bookmark.id}/tags?tagId=${tagId}`, {
        method: "DELETE",
      })

      if (!response.ok) {
        console.error("Error removing tag")
        return
      }

      await new Promise(resolve => setTimeout(resolve, 100))
      onRefresh()
    } catch (error) {
      console.error("Error removing tag:", error)
    }
  }

  const handleRemoveFromCollection = async (collectionId: string) => {
    try {
      const response = await fetch(
        `/api/bookmarks/${bookmark.id}/collections?collectionId=${collectionId}`,
        {
          method: "DELETE",
        }
      )

      if (!response.ok) {
        console.error("Error removing from collection")
        return
      }

      await new Promise(resolve => setTimeout(resolve, 100))
      onRefresh()
    } catch (error) {
      console.error("Error removing from collection:", error)
    }
  }

  // Truncate text for preview
  const TEXT_PREVIEW_LENGTH = 200
  const shouldTruncate = bookmark.tweetText.length > TEXT_PREVIEW_LENGTH
  const displayText = isExpanded || !shouldTruncate
    ? bookmark.tweetText
    : bookmark.tweetText.substring(0, TEXT_PREVIEW_LENGTH) + "..."

  // Get first initial for avatar fallback
  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map(n => n[0])
      .join("")
      .toUpperCase()
      .substring(0, 2)
  }

  return (
    <div className="group rounded-lg border border-slate-800 bg-slate-900 p-4 transition-all hover:border-slate-700">
      {/* Author Header */}
      <div className="mb-3 flex items-start gap-3">
        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-teal-500 to-emerald-500 text-sm font-semibold text-white">
          {getInitials(bookmark.tweetAuthor)}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="truncate font-medium text-gray-200">
              {bookmark.tweetAuthor}
            </h3>
            {/* Platform Icon */}
            {bookmark.platform === "twitter" ? (
              <svg className="h-3.5 w-3.5 flex-shrink-0 text-blue-400" fill="currentColor" viewBox="0 0 24 24">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            ) : (
              <svg className="h-3.5 w-3.5 flex-shrink-0 text-blue-500" fill="currentColor" viewBox="0 0 24 24">
                <path d="M20.5 2h-17A1.5 1.5 0 002 3.5v17A1.5 1.5 0 003.5 22h17a1.5 1.5 0 001.5-1.5v-17A1.5 1.5 0 0020.5 2zM8 19H5v-9h3zM6.5 8.25A1.75 1.75 0 118.3 6.5a1.78 1.78 0 01-1.8 1.75zM19 19h-3v-4.74c0-1.42-.6-1.93-1.38-1.93A1.74 1.74 0 0013 14.19a.66.66 0 000 .14V19h-3v-9h2.9v1.3a3.11 3.11 0 012.7-1.4c1.55 0 3.36.86 3.36 3.66z" />
              </svg>
            )}
          </div>
          <div className="mt-0.5 flex items-center gap-2 text-xs text-gray-500">
            <time>
              {new Date(bookmark.tweetCreatedAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              })}
            </time>
          </div>
        </div>
        {/* View Original Link */}
        <a
          href={bookmark.tweetUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-shrink-0 rounded-md p-1.5 text-gray-500 transition-colors hover:bg-slate-800 hover:text-gray-300"
          title="View original post"
        >
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
            />
          </svg>
        </a>
      </div>

      {/* Post Content */}
      <div className="mb-3">
        <p className="text-sm leading-relaxed text-gray-300">
          {displayText}
        </p>
        {shouldTruncate && (
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="mt-1 text-xs font-medium text-teal-400 hover:text-teal-300"
          >
            {isExpanded ? "Show less" : "Read more"}
          </button>
        )}
      </div>

      {/* Media Preview */}
      {bookmark.hasMedia && bookmark.mediaUrls.length > 0 && (
        <div className="mb-3">
          <div className={`grid gap-1.5 ${bookmark.mediaUrls.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
            {bookmark.mediaUrls.slice(0, 2).map((url, i) => (
              <div
                key={i}
                className="relative aspect-video overflow-hidden rounded-md bg-gray-900"
              >
                <img
                  src={url}
                  alt={`Media ${i + 1}`}
                  className="h-full w-full object-cover cursor-pointer transition-opacity hover:opacity-80"
                  onClick={() => window.open(url, "_blank")}
                />
              </div>
            ))}
          </div>
          {bookmark.mediaUrls.length > 2 && (
            <p className="mt-1.5 text-xs text-gray-500">
              +{bookmark.mediaUrls.length - 2} more
            </p>
          )}
        </div>
      )}

      {/* External Links */}
      {bookmark.hasLinks && bookmark.linkUrls.length > 0 && (
        <div className="mb-3">
          <a
            href={bookmark.linkUrls[0]}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 rounded-md border border-slate-800 bg-slate-950/50 px-3 py-2 text-xs text-gray-400 transition-colors hover:border-slate-700 hover:text-gray-300"
          >
            <svg className="h-3.5 w-3.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
            </svg>
            <span className="truncate">{extractDomain(bookmark.linkUrls[0])}</span>
          </a>
        </div>
      )}

      {/* Tags & Collections */}
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {/* Collections */}
        {bookmark.collections.map((collection) => (
          <span
            key={collection.id}
            className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium"
            style={{
              backgroundColor: (collection.color || "#8b5cf6") + "15",
              borderColor: (collection.color || "#8b5cf6") + "40",
              color: collection.color || "#a78bfa",
            }}
          >
            {collection.name}
            <button
              onClick={() => handleRemoveFromCollection(collection.id)}
              className="hover:opacity-70"
            >
              <svg className="h-2.5 w-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </span>
        ))}

        {/* Tags */}
        {bookmark.tags.map((tag) => (
          <span
            key={tag.id}
            className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium"
            style={{
              backgroundColor: tag.color + "15",
              color: tag.color,
            }}
          >
            #{tag.name}
            <button
              onClick={() => handleRemoveTag(tag.id)}
              className="hover:opacity-70"
            >
              <svg className="h-2.5 w-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </span>
        ))}

        {/* Add Tag Button */}
        <TagSelector
          bookmarkId={bookmark.id}
          currentTags={bookmark.tags}
          onTagsChange={onRefresh}
        />

        {/* Add to Collection Button */}
        <CollectionSelector
          bookmarkId={bookmark.id}
          currentCollections={bookmark.collections}
          onCollectionsChange={onRefresh}
        />
      </div>

      {/* Notes Section */}
      <NotesSection
        bookmarkId={bookmark.id}
        initialNotes={currentNotes}
        onNotesUpdate={(notes) => setCurrentNotes(notes)}
      />
    </div>
  )
}

// Helper function to extract domain from URL
function extractDomain(url: string): string {
  try {
    const urlObj = new URL(url)
    return urlObj.hostname.replace("www.", "")
  } catch {
    return url
  }
}
