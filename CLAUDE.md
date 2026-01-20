# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

BookmarkX is a multi-platform bookmarks organizer for Twitter and LinkedIn, built with Next.js 15 (App Router), TypeScript, and Prisma. It allows users to sync, search, and organize their social media bookmarks with automatic AI tagging (planned).

**Platforms Supported:**
- Twitter/X: OAuth 2.0 API integration (requires Twitter API Basic tier for `bookmark.read` scope)
- LinkedIn: Browser extension for scraping saved posts (no official API available)

**Tech Stack:**
- Framework: Next.js 15 (App Router) + TypeScript
- Database: SQLite (local) / Turso (production) with Prisma ORM
- Auth: NextAuth.js v5 with Twitter OAuth 2.0
- AI: OpenAI GPT-4o-mini (Batch API - planned)
- Styling: Tailwind CSS
- Deployment: Vercel

## Essential Commands

### Development
```bash
# Start development server
npm run dev

# Build for production
npm run build

# Start production server
npm run start

# Run linter
npm run lint

# Type checking
npx tsc --noEmit
```

### Database Management
```bash
# Generate Prisma Client (run after schema changes)
npx prisma generate

# Create a new migration
npx prisma migrate dev --name <migration-name>

# Reset database (WARNING: deletes all data)
npx prisma migrate reset

# Open database GUI
npx prisma studio
```

### Environment Setup
```bash
# Generate AUTH_SECRET
openssl rand -base64 32
```

## Architecture Overview

### Authentication Flow
- **NextAuth.js v5** with database session strategy (not JWT)
- Twitter OAuth 2.0 with required scopes: `users.read`, `tweet.read`, `bookmark.read`, `offline.access`
- Auth config: `src/lib/auth.ts`
- Session callback enriches user data with Twitter info (twitterId, twitterHandle, sync settings)
- Account linking event updates user record with Twitter profile data
- Twitter access tokens stored in `Account` table for API calls

### Twitter API Integration
- **Client:** `src/lib/twitter/client.ts` wraps `twitter-api-v2` library
- Access tokens retrieved from database (not from session) via `getTwitterClient(userId)`
- Uses Twitter API v2 bookmarks endpoint with expansions for author and media data
- Rate limiting: 180 requests per 15 minutes (handled by RateLimiter in sync-service)
- Pagination: Fetches max 800 bookmarks (8 pages × 100 per page)

### Bookmark Sync System
- **Service:** `src/lib/sync/sync-service.ts` - main sync orchestration
- Incremental sync based on `lastSyncAt` timestamp
- Creates `SyncJob` records to track sync operations (status: pending/running/completed/failed)
- Rate limiter prevents Twitter API quota exhaustion
- Sync stops early if it encounters previously synced bookmarks
- Updates existing bookmarks if content changed, creates new ones otherwise

### Database Schema
Key relationships:
- **User** → many Accounts (OAuth providers), Sessions, Bookmarks, Collections, Tags
- **Bookmark** → many BookmarkTag (join table), many BookmarkCollection (join table)
- **Tag/Collection** → scoped per user (not global)
- Media URLs and link URLs stored as JSON strings in bookmark record
- **SyncJob** and **AIJob** track background operations

**Platform Support:**
- `platform` field on Bookmark: "twitter" or "linkedin"
- Unique constraint: `userId_platform_tweetId` (allows same post ID across platforms)
- Field names use Twitter naming (`tweetId`, `tweetText`) but serve both platforms

Special fields:
- `userId_platform_tweetId` unique constraint prevents duplicate bookmarks per platform
- `aiProcessed` flag indicates if bookmark has been tagged by AI (future feature)
- `syncEnabled` and `autoTag` user preferences stored on User model

### LinkedIn Browser Extension
Since LinkedIn doesn't provide a public API for saved posts, we use a browser extension:

**Architecture:**
- **Location:** `browser-extension/` directory (separate from Next.js app)
- **Manifest V3** extension for Chrome/Firefox
- **Content Script** (`scripts/content.js`): Runs on linkedin.com, extracts saved posts from DOM
- **Popup** (`popup.html` + `scripts/popup.js`): User interface for triggering sync
- **Background Script** (`scripts/background.js`): Manages extension state

**How it works:**
1. User navigates to https://www.linkedin.com/my-items/saved-posts/
2. Content script auto-scrolls page to load more posts
3. Extracts post data from DOM (text, author, media, links, timestamps)
4. Popup sends extracted data to `/api/linkedin/sync`
5. Uses browser session cookies for authentication (user must be logged in to BookmarkX)

**Limitations:**
- Fragile: LinkedIn DOM changes break extraction
- Manual trigger: No automatic background sync
- Requires extension installation
- Must be on LinkedIn saved posts page

### API Routes (Next.js App Router)
All routes in `src/app/api/`:
- `GET /api/bookmarks` - List bookmarks with pagination, filtering, search, platform filter
- `POST /api/bookmarks/sync` - Trigger manual Twitter sync for authenticated user
- `POST /api/linkedin/sync` - Receive LinkedIn posts from browser extension
- `GET /api/sync/cron` - Automatic Twitter sync endpoint (secured with CRON_SECRET)
- `/api/auth/[...nextauth]/route.ts` - NextAuth handlers

Auth pattern: All protected routes use `await auth()` to get session, check `session?.user?.id`

**Platform filtering:**
- `/api/bookmarks?platform=twitter` - Only Twitter bookmarks
- `/api/bookmarks?platform=linkedin` - Only LinkedIn posts
- `/api/bookmarks` - All platforms

### Type Safety
- Prisma generates types from schema
- Custom types in `src/lib/twitter/types.ts` for Twitter API responses
- Custom types in `src/types/linkedin.ts` for LinkedIn extension communication
- NextAuth types extended in `src/types/next-auth.d.ts` to include custom user fields
- Path alias `@/*` maps to `src/*` (configured in tsconfig.json)

## Important Implementation Details

### Database Adapter Quirk
NextAuth with PrismaAdapter uses database sessions. The session callback must query the database to include custom fields (twitterId, etc.) because they're not in the default session object.

### Twitter Token Refresh
Access tokens from Twitter OAuth include refresh tokens (due to `offline.access` scope). NextAuth automatically refreshes expired tokens.

### Sync Performance
- Sync fetches all pages concurrently would hit rate limits - uses sequential fetching with rate limiter
- Early termination when reaching `lastSyncAt` prevents re-processing old bookmarks
- Individual bookmark upserts (not batch) to handle unique constraint properly

### JSON Field Storage
SQLite doesn't have native JSON type. Media URLs and link URLs stored as JSON strings:
```typescript
mediaUrls: JSON.stringify(bookmark.mediaUrls)
// When reading:
const urls = JSON.parse(bookmark.mediaUrls || '[]')
```

### Planned AI Features
Schema ready for AI tagging (GPT-4o-mini via Batch API):
- `aiProcessed`, `aiSummary`, `aiProcessedAt` fields on Bookmark
- `AIJob` model tracks batch processing jobs
- `autoTag` user preference to enable/disable

## Environment Variables

Required for local development (`.env.local`):
```
DATABASE_URL="file:./dev.db"
AUTH_SECRET="<openssl rand -base64 32>"
NEXTAUTH_URL="http://localhost:3000"
AUTH_TWITTER_ID="<from Twitter Developer Portal>"
AUTH_TWITTER_SECRET="<from Twitter Developer Portal>"
OPENAI_API_KEY="<optional, for AI features>"
CRON_SECRET="<random string for production cron>"
```

Production (Vercel) uses Turso database URL format:
```
DATABASE_URL="libsql://db-name-username.turso.io?authToken=<token>"
```

## Common Workflows

### Adding a New API Endpoint
1. Create route file in `src/app/api/<path>/route.ts`
2. Export HTTP method functions (GET, POST, etc.)
3. Use `auth()` for authentication check
4. Return `NextResponse.json()` for responses

### Modifying Database Schema
1. Edit `prisma/schema.prisma`
2. Run `npx prisma generate` to update Prisma Client types
3. Run `npx prisma migrate dev --name <description>` to create migration
4. TypeScript types automatically update throughout codebase

### Adding User Settings
1. Add field to `User` model in Prisma schema
2. Update session callback in `src/lib/auth.ts` to include in session
3. Extend types in `src/types/next-auth.d.ts`
4. Regenerate Prisma Client and create migration
