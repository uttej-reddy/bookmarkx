import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import Link from "next/link"

export default async function Home() {
  const session = await auth()

  if (session) {
    redirect("/dashboard")
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <div className="max-w-4xl px-6 text-center">
        <h1 className="text-6xl font-bold text-gray-900">
          BookmarkX
        </h1>
        <p className="mt-6 text-xl text-gray-600">
          Organize your Twitter & LinkedIn bookmarks with AI-powered tagging
        </p>
        <p className="mt-4 text-lg text-gray-500">
          No more endless scrolling. Find what you need instantly across platforms with smart search and automatic categorization.
        </p>

        <div className="mt-10">
          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-8 py-4 text-lg font-semibold text-white shadow-lg hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            Get Started
          </Link>
        </div>

        <div className="mt-16 grid gap-8 sm:grid-cols-3">
          <div className="rounded-lg bg-white p-6 shadow-md">
            <div className="text-3xl">🔄</div>
            <h3 className="mt-4 font-semibold text-gray-900">Multi-Platform</h3>
            <p className="mt-2 text-sm text-gray-600">
              Sync Twitter bookmarks via API and LinkedIn saved posts via browser extension.
            </p>
          </div>

          <div className="rounded-lg bg-white p-6 shadow-md">
            <div className="text-3xl">🤖</div>
            <h3 className="mt-4 font-semibold text-gray-900">AI Tagging</h3>
            <p className="mt-2 text-sm text-gray-600">
              Smart AI automatically categorizes and tags your bookmarks across all platforms.
            </p>
          </div>

          <div className="rounded-lg bg-white p-6 shadow-md">
            <div className="text-3xl">🔍</div>
            <h3 className="mt-4 font-semibold text-gray-900">Smart Search</h3>
            <p className="mt-2 text-sm text-gray-600">
              Find anything instantly with platform filters, tags, and full-text search.
            </p>
          </div>
        </div>

        <div className="mt-12 text-sm text-gray-500">
          <p>Free to host on Vercel. AI tagging costs ~$0.02 per 1,000 bookmarks.</p>
        </div>
      </div>
    </div>
  )
}
