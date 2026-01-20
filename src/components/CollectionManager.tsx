"use client"

import { useState, useEffect } from "react"

interface Collection {
  id: string
  name: string
  description: string | null
  color: string | null
  icon: string | null
  _count?: {
    bookmarks: number
  }
}

interface CollectionManagerProps {
  onClose: () => void
  onCollectionsChange: () => void
}

const PRESET_COLORS = [
  "#3b82f6", // blue
  "#10b981", // green
  "#f59e0b", // yellow
  "#ef4444", // red
  "#8b5cf6", // purple
  "#ec4899", // pink
  "#14b8a6", // teal
  "#f97316", // orange
]

export default function CollectionManager({
  onClose,
  onCollectionsChange,
}: CollectionManagerProps) {
  const [collections, setCollections] = useState<Collection[]>([])
  const [loading, setLoading] = useState(true)
  const [newCollectionName, setNewCollectionName] = useState("")
  const [newCollectionDescription, setNewCollectionDescription] = useState("")
  const [selectedColor, setSelectedColor] = useState(PRESET_COLORS[0])
  const [error, setError] = useState("")

  useEffect(() => {
    fetchCollections()
  }, [])

  const fetchCollections = async () => {
    try {
      const response = await fetch("/api/collections")
      const data = await response.json()
      setCollections(data.collections || [])
    } catch (error) {
      console.error("Error fetching collections:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateCollection = async () => {
    if (!newCollectionName.trim()) {
      setError("Collection name is required")
      return
    }

    try {
      const response = await fetch("/api/collections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newCollectionName.trim(),
          description: newCollectionDescription.trim() || null,
          color: selectedColor,
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        setError(data.error || "Failed to create collection")
        return
      }

      setNewCollectionName("")
      setNewCollectionDescription("")
      setSelectedColor(PRESET_COLORS[0])
      setError("")
      await fetchCollections()
      onCollectionsChange()
    } catch (error) {
      setError("Failed to create collection")
    }
  }

  const handleDeleteCollection = async (collectionId: string) => {
    if (
      !confirm(
        "Delete this collection? Bookmarks won't be deleted, just removed from this collection."
      )
    ) {
      return
    }

    try {
      await fetch(`/api/collections/${collectionId}`, {
        method: "DELETE",
      })
      await fetchCollections()
      onCollectionsChange()
    } catch (error) {
      console.error("Error deleting collection:", error)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="w-full max-w-2xl rounded-lg bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">
            Manage Collections
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <svg
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Create New Collection */}
        <div className="mb-6 rounded-lg border border-gray-200 p-4">
          <h3 className="mb-3 font-semibold text-gray-900">
            Create New Collection
          </h3>

          <div className="space-y-3">
            <div>
              <input
                type="text"
                value={newCollectionName}
                onChange={(e) => setNewCollectionName(e.target.value)}
                placeholder="Collection name..."
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleCreateCollection()
                }}
              />
            </div>

            <div>
              <input
                type="text"
                value={newCollectionDescription}
                onChange={(e) => setNewCollectionDescription(e.target.value)}
                placeholder="Description (optional)..."
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Color
              </label>
              <div className="flex gap-2">
                {PRESET_COLORS.map((color) => (
                  <button
                    key={color}
                    onClick={() => setSelectedColor(color)}
                    className={`h-8 w-8 rounded-full border-2 ${
                      selectedColor === color
                        ? "border-gray-900 scale-110"
                        : "border-transparent"
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>

            {error && <div className="text-sm text-red-600">{error}</div>}

            <button
              onClick={handleCreateCollection}
              className="w-full rounded-md bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
            >
              Create Collection
            </button>
          </div>
        </div>

        {/* Existing Collections */}
        <div>
          <h3 className="mb-3 font-semibold text-gray-900">
            Your Collections
          </h3>

          {loading ? (
            <div className="text-center text-gray-500">Loading...</div>
          ) : collections.length === 0 ? (
            <div className="text-center text-gray-500">
              No collections yet. Create one above!
            </div>
          ) : (
            <div className="space-y-2">
              {collections.map((collection) => (
                <div
                  key={collection.id}
                  className="flex items-center justify-between rounded-lg border border-gray-200 p-3 hover:bg-gray-50"
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div
                      className="h-4 w-4 rounded-full flex-shrink-0"
                      style={{
                        backgroundColor: collection.color || "#3b82f6",
                      }}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-gray-900">
                        {collection.name}
                      </div>
                      {collection.description && (
                        <div className="text-sm text-gray-600 truncate">
                          {collection.description}
                        </div>
                      )}
                    </div>
                    <span className="text-sm text-gray-500 flex-shrink-0">
                      {collection._count?.bookmarks || 0} bookmarks
                    </span>
                  </div>

                  <button
                    onClick={() => handleDeleteCollection(collection.id)}
                    className="ml-3 text-red-600 hover:text-red-800 flex-shrink-0"
                  >
                    <svg
                      className="h-5 w-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                      />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
