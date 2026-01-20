"use client"

import { Suspense } from "react"
import { signIn } from "next-auth/react"
import { useSearchParams } from "next/navigation"

function LoginError() {
  const searchParams = useSearchParams()
  const error = searchParams.get("error")

  if (!error) return null

  return (
    <div className="rounded-md bg-red-50 p-4">
      <p className="text-sm text-red-800">
        {error === "OAuthSignin" && "Error connecting to Twitter"}
        {error === "OAuthCallback" && "Error during authentication"}
        {error === "OAuthCreateAccount" && "Could not create account"}
        {error === "Callback" && "Error during callback"}
        {!["OAuthSignin", "OAuthCallback", "OAuthCreateAccount", "Callback"].includes(error) &&
          "An error occurred during authentication"}
      </p>
    </div>
  )
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="w-full max-w-md space-y-8 rounded-lg bg-white p-8 shadow-xl">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900">BookmarkX</h1>
          <p className="mt-2 text-sm text-gray-600">
            Organize your Twitter & LinkedIn bookmarks with AI
          </p>
        </div>

        <Suspense fallback={<div></div>}>
          <LoginError />
        </Suspense>

        <div className="space-y-4">
          <button
            onClick={() => signIn("twitter", { callbackUrl: "/dashboard" })}
            className="w-full flex items-center justify-center gap-3 rounded-md bg-blue-500 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
            Sign in with Twitter
          </button>

          <div className="text-center text-xs text-gray-500">
            <p>Sign in to access your dashboard</p>
            <p className="mt-1">Twitter for API sync • LinkedIn via browser extension</p>
          </div>
        </div>

        <div className="space-y-2 rounded-md bg-gray-50 p-4 text-xs text-gray-600">
          <h3 className="font-semibold text-gray-900">Features:</h3>
          <ul className="list-inside list-disc space-y-1">
            <li>Multi-platform: Twitter & LinkedIn bookmarks</li>
            <li>AI-powered automatic tagging (coming soon)</li>
            <li>Advanced search and platform filters</li>
            <li>Organize into collections</li>
            <li>Export to CSV/JSON (coming soon)</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
