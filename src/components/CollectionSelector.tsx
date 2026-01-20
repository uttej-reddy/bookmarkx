"use client"

import { useState, useEffect, useRef } from "react"

interface Collection {
  id: string
  name: string
  description: string | null
  color: string | null
}

interface CollectionSelectorProps {
  bookmarkId: string
  currentCollections: Collection[]
  onCollectionsChange: () => void
}

export default function CollectionSelector({
  bookmarkId,
  currentCollections,
  onCollectionsChange,
}: CollectionSelectorProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [allCollections, setAllCollections] = useState<Collection[]>([])
  const [loading, setLoading] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (isOpen) {
      fetchCollections()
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

  const fetchCollections = async () => {
    try {
      setLoading(true)
      const response = await fetch("/api/collections")
      const data = await response.json()
      setAllCollections(data.collections || [])
    } catch (error) {
      console.error("Error fetching collections:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleAddToCollection = async (collectionId: string) => {
    try {
      const response = await fetch(`/api/bookmarks/${bookmarkId}/collections`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collectionId }),
      })

      if (!response.ok) {
        let errorMsg = `Failed to add to collection (${response.status})`
        try {
          const error = await response.json()
          errorMsg = error.error || errorMsg
        } catch {
          // Response is not JSON
        }
        console.error("Error adding to collection:", errorMsg)
        return
      }

      // Wait a bit for the database to update
      await new Promise(resolve => setTimeout(resolve, 100))
      onCollectionsChange()
    } catch (error) {
      console.error("Error adding to collection:", error)
    }
  }

  const currentCollectionIds = currentCollections.map((c) => c.id)
  const availableCollections = allCollections.filter(
    (c) => !currentCollectionIds.includes(c.id)
  )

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
            d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
          />
        </svg>
        Add to Collection
      </button>

      {isOpen && (
        <div className="absolute left-0 top-full z-10 mt-1 w-64 rounded-lg border border-gray-200 bg-white shadow-lg">
          <div className="max-h-64 overflow-y-auto p-2">
            {loading ? (
              <div className="p-3 text-center text-sm text-gray-500">
                Loading...
              </div>
            ) : availableCollections.length === 0 ? (
              <div className="p-3 text-center text-sm text-gray-500">
                No collections available. Create one first!
              </div>
            ) : (
              <div className="space-y-1">
                {availableCollections.map((collection) => (
                  <button
                    key={collection.id}
                    onClick={() => {
                      handleAddToCollection(collection.id)
                      setIsOpen(false)
                    }}
                    className="flex w-full items-center gap-2 rounded p-2 text-left hover:bg-gray-100"
                  >
                    <div
                      className="h-3 w-3 rounded-full flex-shrink-0"
                      style={{
                        backgroundColor: collection.color || "#3b82f6",
                      }}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-gray-900">
                        {collection.name}
                      </div>
                      {collection.description && (
                        <div className="text-xs text-gray-600 truncate">
                          {collection.description}
                        </div>
                      )}
                    </div>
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
