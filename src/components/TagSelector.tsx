"use client"

import { useState, useEffect, useRef } from "react"

interface Tag {
  id: string
  name: string
  color: string
}

interface TagSelectorProps {
  bookmarkId: string
  currentTags: Tag[]
  onTagsChange: () => void
}

export default function TagSelector({
  bookmarkId,
  currentTags,
  onTagsChange,
}: TagSelectorProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [allTags, setAllTags] = useState<Tag[]>([])
  const [loading, setLoading] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (isOpen) {
      fetchTags()
    }
  }, [isOpen])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const fetchTags = async () => {
    try {
      setLoading(true)
      const response = await fetch("/api/tags")
      const data = await response.json()
      setAllTags(data.tags || [])
    } catch (error) {
      console.error("Error fetching tags:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleAddTag = async (tagId: string) => {
    try {
      const response = await fetch(`/api/bookmarks/${bookmarkId}/tags`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tagId }),
      })

      if (!response.ok) {
        let errorMsg = `Failed to add tag (${response.status})`
        try {
          const error = await response.json()
          errorMsg = error.error || errorMsg
        } catch {
          // Response is not JSON
        }
        console.error("Error adding tag:", errorMsg)
        return
      }

      // Wait a bit for the database to update
      await new Promise(resolve => setTimeout(resolve, 100))
      onTagsChange()
    } catch (error) {
      console.error("Error adding tag:", error)
    }
  }

  const handleRemoveTag = async (tagId: string) => {
    try {
      await fetch(`/api/bookmarks/${bookmarkId}/tags?tagId=${tagId}`, {
        method: "DELETE",
      })
      onTagsChange()
    } catch (error) {
      console.error("Error removing tag:", error)
    }
  }

  const currentTagIds = currentTags.map((t) => t.id)
  const availableTags = allTags.filter((t) => !currentTagIds.includes(t.id))

  return (
    <div className="relative inline-block" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center gap-1 rounded-full border border-gray-300 px-3 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50"
      >
        <svg
          className="h-3 w-3"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 4v16m8-8H4"
          />
        </svg>
        Add Tag
      </button>

      {isOpen && (
        <div className="absolute left-0 top-full z-10 mt-1 w-64 rounded-lg border border-gray-200 bg-white shadow-lg">
          <div className="max-h-64 overflow-y-auto p-2">
            {loading ? (
              <div className="p-3 text-center text-sm text-gray-500">
                Loading...
              </div>
            ) : availableTags.length === 0 ? (
              <div className="p-3 text-center text-sm text-gray-500">
                No tags available. Create one first!
              </div>
            ) : (
              <div className="space-y-1">
                {availableTags.map((tag) => (
                  <button
                    key={tag.id}
                    onClick={() => {
                      handleAddTag(tag.id)
                      setIsOpen(false)
                    }}
                    className="flex w-full items-center gap-2 rounded p-2 text-left hover:bg-gray-100"
                  >
                    <div
                      className="h-3 w-3 rounded-full flex-shrink-0"
                      style={{ backgroundColor: tag.color }}
                    />
                    <span className="text-sm text-gray-900">{tag.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
