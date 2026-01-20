# BookmarkX - Multi-Platform Bookmarks Organizer

AI-powered bookmarks organizer for Twitter and LinkedIn with smart tagging, automatic sync, and advanced search.

## Features

- ✅ **Multi-Platform**: Support for both Twitter and LinkedIn bookmarks
- ✅ **Auto-Sync (Twitter)**: Automatically sync Twitter bookmarks every 6 hours (requires Twitter API Basic tier)
- ✅ **Browser Extension (LinkedIn)**: Chrome/Firefox extension to sync LinkedIn saved posts
- ✅ **Real-time Search**: Full-text search across all bookmarks
- ✅ **Platform Filtering**: Filter bookmarks by Twitter, LinkedIn, or view all
- ✅ **Simple Dashboard**: Clean interface to browse and manage bookmarks
- 🔜 **AI Tagging**: Smart AI-powered automatic categorization
- 🔜 **Collections**: Organize bookmarks into folders
- 🔜 **Export**: Export to CSV/JSON
- ✅ **Free Hosting**: Deploy on Vercel for free

## Tech Stack

- **Framework**: Next.js 15 (App Router) + TypeScript
- **Database**: SQLite with Prisma ORM (local), Turso (production)
- **Auth**: NextAuth.js v5 with Twitter OAuth 2.0
- **AI**: OpenAI GPT-4o-mini (Batch API)
- **Deployment**: Vercel
- **Styling**: Tailwind CSS

## Prerequisites

1. **Node.js** 18+ installed
2. **Twitter Developer Account** (free) - [developer.twitter.com](https://developer.twitter.com)
3. **OpenAI API Key** (optional for AI features) - [platform.openai.com](https://platform.openai.com)

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Setup Twitter Developer Account

1. Go to [developer.twitter.com](https://developer.twitter.com) and sign up
2. Create a new app:
   - Name: "BookmarkX" (or any name)
   - Type: "Web App, Automated App"
3. Enable OAuth 2.0:
   - Go to app settings → User authentication settings
   - Enable OAuth 2.0
   - Type: Web App
   - **Callback URL**: `http://localhost:3000/api/auth/callback/twitter`
   - Website URL: `http://localhost:3000`
   - Permissions: **Read**
   - Scopes: `tweet.read`, `users.read`, `bookmark.read`, `offline.access`
4. Save **Client ID** and **Client Secret**

### 3. Configure Environment Variables

Update `.env.local` with your credentials:

```env
# Database (already configured for local development)
DATABASE_URL="file:./dev.db"

# Generate AUTH_SECRET with: openssl rand -base64 32
AUTH_SECRET="your-generated-secret-here"
NEXTAUTH_URL="http://localhost:3000"

# From Twitter Developer Portal
AUTH_TWITTER_ID="your-twitter-client-id"
AUTH_TWITTER_SECRET="your-twitter-client-secret"

# From OpenAI (optional, for AI features)
OPENAI_API_KEY="sk-your-openai-api-key"

# For production cron jobs
CRON_SECRET="your-random-secret"
```

**Generate AUTH_SECRET:**
```bash
openssl rand -base64 32
```

### 4. Setup Database

```bash
npx prisma generate
npx prisma migrate dev
```

### 5. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser!

## Usage

### First Time Setup

1. Click **"Get Started"** on the landing page
2. **Sign in with Twitter/X**
3. Authorize the app to access your bookmarks
4. Click **"Sync Bookmarks"** to fetch your bookmarks

### Syncing Twitter Bookmarks

**Note:** Twitter's bookmark API requires **Twitter API Basic tier ($100/month)**. Free tier does not include `bookmark.read` scope.

- **Manual**: Click "Sync Bookmarks" button in dashboard
- **Automatic**: Set up Vercel Cron Jobs after deployment

### Syncing LinkedIn Saved Posts

Since LinkedIn doesn't provide a public API for saved posts, we use a browser extension:

1. **Install the Extension**:
   - Open `browser-extension` folder
   - Follow instructions in `browser-extension/README.md`
   - Load the extension in Chrome or Firefox

2. **Sync Posts**:
   - Navigate to https://www.linkedin.com/my-items/saved-posts/
   - Click the BookmarkX extension icon
   - Click "Sync Saved Posts"
   - Posts will be extracted and sent to your BookmarkX dashboard

3. **View in Dashboard**:
   - LinkedIn posts appear alongside Twitter bookmarks
   - Use the platform filter to show only LinkedIn posts
   - Search works across both platforms

### Searching & Filtering

- Use the **platform filter** to show Twitter, LinkedIn, or all bookmarks
- Use the **search bar** to filter by post text or author name
- Results update in real-time as you type

## Deployment to Vercel (Free)

### 1. Setup Production Database (Turso)

```bash
# Install Turso CLI
npm install --global @turso/cli

# Sign up and login
turso auth signup

# Create production database
turso db create bookmarkx-prod

# Get database URL
turso db show bookmarkx-prod

# Create auth token
turso db tokens create bookmarkx-prod
```

Your `DATABASE_URL` will look like:
```
libsql://bookmarkx-prod-<username>.turso.io?authToken=<token>
```

### 2. Deploy to Vercel

```bash
# Install Vercel CLI (if not installed)
npm i -g vercel

# Deploy
vercel
```

### 3. Set Environment Variables in Vercel

Go to your Vercel project dashboard → Settings → Environment Variables, and add:

- `DATABASE_URL`: Your Turso database URL (from step 1)
- `AUTH_SECRET`: Same as local (use `openssl rand -base64 32`)
- `NEXTAUTH_URL`: Your Vercel deployment URL (e.g., `https://your-app.vercel.app`)
- `AUTH_TWITTER_ID`: Your Twitter Client ID
- `AUTH_TWITTER_SECRET`: Your Twitter Client Secret
- `OPENAI_API_KEY`: Your OpenAI API key (optional)
- `CRON_SECRET`: Generate a random string for securing cron endpoint

### 4. Update Twitter OAuth Callback

In Twitter Developer Portal, add production callback URL:
```
https://your-app.vercel.app/api/auth/callback/twitter
```

### 5. Setup Automatic Sync (Optional)

Create `vercel.json` in project root:

```json
{
  "crons": [
    {
      "path": "/api/sync/cron",
      "schedule": "0 */6 * * *"
    }
  ]
}
```

This syncs bookmarks every 6 hours for all users automatically!

## Project Structure

```
bookmarkx/
├── prisma/
│   ├── schema.prisma          # Database schema
│   └── migrations/            # Database migrations
├── src/
│   ├── app/
│   │   ├── page.tsx           # Landing page
│   │   ├── login/page.tsx     # Login page
│   │   ├── dashboard/page.tsx # Main dashboard
│   │   └── api/               # API routes
│   │       ├── auth/          # NextAuth endpoints
│   │       └── bookmarks/     # Bookmark APIs
│   ├── components/
│   │   └── providers/         # React providers
│   ├── lib/
│   │   ├── auth.ts            # NextAuth config
│   │   ├── db.ts              # Prisma client
│   │   ├── twitter/           # Twitter API integration
│   │   │   ├── client.ts      # Twitter API client
│   │   │   └── types.ts       # TypeScript types
│   │   └── sync/              # Sync service
│   │       └── sync-service.ts
│   └── types/                 # TypeScript types
└── README.md
```

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/bookmarks` | GET | Get bookmarks with pagination and filtering |
| `/api/bookmarks/sync` | POST | Manually trigger bookmark sync |
| `/api/sync/cron` | GET | Cron endpoint for automatic sync (secured) |

### Query Parameters for `/api/bookmarks`:
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 20)
- `search`: Search query for filtering

## Cost Breakdown

### Infrastructure (Free Tier)
- **Vercel**: $0 (100GB bandwidth, unlimited requests)
- **Turso Database**: $0 (500 DBs, 1GB storage, 1B row reads/month)
- **NextAuth.js**: $0

### AI Tagging (Coming Soon)
- **OpenAI GPT-4o-mini**: ~$0.02 per 1,000 bookmarks
- **Monthly estimates**:
  - 1,000 bookmarks: ~$0.02/month
  - 10,000 bookmarks: ~$0.20/month

## Troubleshooting

### Twitter OAuth Errors

**Error: redirect_uri_mismatch**
- Make sure callback URL in Twitter Developer Portal matches exactly
- Local: `http://localhost:3000/api/auth/callback/twitter`
- Production: `https://your-domain.vercel.app/api/auth/callback/twitter`

**Error: OAuthCallback**
- Check that scopes include `bookmark.read`
- Make sure OAuth 2.0 is enabled (not OAuth 1.0a)

**No access token**
- User may need to reconnect Twitter account
- Check that permissions are set to "Read"

### Sync Issues

**Rate Limit Errors**
- Twitter API allows 180 requests/15min
- App handles this automatically with built-in rate limiter
- Just wait a few minutes and try again

**No bookmarks found**
- Make sure you have bookmarks on Twitter/X
- Check that OAuth scopes include `bookmark.read`

**Old bookmarks missing**
- Twitter API only returns 800 most recent bookmarks
- This is a Twitter API limitation

### Database Issues

**Migration errors**
```bash
# Reset database and migrations
rm -rf prisma/migrations prisma/dev.db
npx prisma migrate dev --name init
```

**Prisma Client errors**
```bash
# Regenerate Prisma Client
npx prisma generate
```

## Development Commands

### Database

```bash
# Generate Prisma Client
npx prisma generate

# Create migration
npx prisma migrate dev --name <migration-name>

# Reset database
npx prisma migrate reset

# Open Prisma Studio (database GUI)
npx prisma studio
```

### Build

```bash
# Development
npm run dev

# Production build
npm run build
npm run start

# Type checking
npx tsc --noEmit
```

## Roadmap

- [ ] AI-powered auto-tagging with GPT-4o-mini
- [ ] Collections/folders for organizing bookmarks
- [ ] Advanced filtering (by date, media type, has links)
- [ ] Tag management (create, edit, delete, assign)
- [ ] Export functionality (CSV, JSON, PDF with images)
- [ ] Browser extension for quick bookmarking
- [ ] Public collection sharing
- [ ] Analytics dashboard (trends, most-used tags)
- [ ] Multi-platform support (LinkedIn, Bluesky)

## Contributing

This is a personal project, but feel free to fork and customize!

## License

MIT

## Questions?

Check the Troubleshooting section above or review the setup steps carefully. Make sure all environment variables are set correctly!
