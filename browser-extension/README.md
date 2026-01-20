# BookmarkX Browser Extension

Chrome/Firefox extension to sync LinkedIn saved posts to BookmarkX.

## Features

- 📥 Extract saved posts from LinkedIn
- 🔄 Auto-sync to BookmarkX backend
- 🔍 Preserves all post metadata (text, author, media, links)
- 🚀 One-click sync from LinkedIn saved posts page

## Installation

### Chrome

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode" (toggle in top right)
3. Click "Load unpacked"
4. Select the `browser-extension` folder
5. The BookmarkX extension should now appear in your extensions

### Firefox

1. Open Firefox and navigate to `about:debugging#/runtime/this-firefox`
2. Click "Load Temporary Add-on"
3. Navigate to the `browser-extension` folder and select `manifest.json`
4. The extension will be loaded (note: temporary extensions are removed when Firefox closes)

## Usage

1. **Log in to BookmarkX**: Open http://localhost:3000 (or your BookmarkX URL) and sign in

2. **Navigate to LinkedIn Saved Posts**:
   - Go to https://www.linkedin.com/my-items/saved-posts/
   - Make sure you're logged in to LinkedIn

3. **Sync Posts**:
   - Click the BookmarkX extension icon in your browser toolbar
   - Click "Sync Saved Posts"
   - The extension will:
     - Scroll through your saved posts page
     - Extract all post data
     - Send it to your BookmarkX backend
     - Show sync results

4. **Configure API URL** (if needed):
   - In the extension popup, set your BookmarkX URL
   - Default: `http://localhost:3000`
   - For production: `https://your-app.vercel.app`

## How It Works

1. **Content Script** (`scripts/content.js`):
   - Runs on LinkedIn pages
   - Extracts post data from DOM
   - Auto-scrolls to load more posts

2. **Popup** (`popup.html` + `scripts/popup.js`):
   - User interface for syncing
   - Triggers content script
   - Sends data to BookmarkX API

3. **Background Script** (`scripts/background.js`):
   - Manages extension state
   - Stores configuration

## API Endpoint

The extension sends POST requests to:
```
POST /api/linkedin/sync
Content-Type: application/json

{
  "posts": [
    {
      "postId": "7123456789",
      "postText": "Post content...",
      "postAuthor": "John Doe",
      "postAuthorId": "johndoe",
      "postUrl": "https://linkedin.com/posts/...",
      "postCreatedAt": "2024-01-15T10:30:00Z",
      "hasMedia": true,
      "mediaUrls": ["https://..."],
      "hasLinks": false,
      "linkUrls": []
    }
  ]
}
```

## Troubleshooting

### "Please log in to BookmarkX first"
- Make sure you're logged in to BookmarkX in your browser
- The extension uses your browser's session cookies

### "Please navigate to LinkedIn Saved Posts page"
- You must be on: https://www.linkedin.com/my-items/saved-posts/
- Make sure you're logged in to LinkedIn

### "No saved posts found"
- Make sure you have saved posts on LinkedIn
- Try scrolling manually first to ensure posts are loaded
- LinkedIn's DOM structure may have changed - check console for errors

### Extension not working
- Check browser console (F12) for errors
- Make sure BookmarkX backend is running
- Verify API URL in extension settings

## Development

To modify the extension:

1. Edit files in `browser-extension/`
2. Reload extension in `chrome://extensions/` (click reload icon)
3. Test on LinkedIn saved posts page

## Icons

The extension requires icons. Create icons with these dimensions:
- `icons/icon16.png` - 16x16px
- `icons/icon32.png` - 32x32px
- `icons/icon48.png` - 48x48px
- `icons/icon128.png` - 128x128px

For now, you can use placeholder images or create simple bookmark icons.

## Privacy & Security

- Extension only runs on linkedin.com
- Data is sent directly to YOUR BookmarkX instance
- No data is sent to third parties
- Uses your existing browser session for authentication
- All data stays within your control

## Limitations

- LinkedIn may change their DOM structure, breaking extraction
- Maximum scrolls limited to prevent rate limiting
- Must manually trigger sync (no automatic background sync)
- Requires LinkedIn page to be open

## License

MIT - Part of the BookmarkX project
