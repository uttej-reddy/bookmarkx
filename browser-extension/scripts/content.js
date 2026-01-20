// Content script that runs on LinkedIn pages to extract saved posts

/**
 * Extract saved posts from LinkedIn's saved posts page
 */
function extractSavedPosts() {
  const posts = [];

  // LinkedIn uses obfuscated class names, so we target the structure
  // Try multiple selectors to find the posts container
  let scrollContent = document.querySelector('.scaffold-finite-scroll__content');

  if (!scrollContent) {
    // Try alternative selectors
    scrollContent = document.querySelector('[class*="scaffold-finite-scroll"]');
  }

  if (!scrollContent) {
    // Try finding the main content area
    scrollContent = document.querySelector('main ul');
  }

  if (!scrollContent) {
    // Last resort: find any list container with multiple posts
    const allLists = document.querySelectorAll('ul');
    for (const list of allLists) {
      const listItems = list.querySelectorAll('li');
      if (listItems.length > 3) {
        scrollContent = list;
        console.log('Found potential posts container with', listItems.length, 'items');
        break;
      }
    }
  }

  if (!scrollContent) {
    console.error('Could not find scroll content container. Please make sure you are on the LinkedIn Saved Posts page.');
    return posts;
  }

  console.log('Found posts container:', scrollContent.className || 'unknown class');

  // Get all li elements that are likely posts (they contain links and text)
  const postElements = scrollContent.querySelectorAll('li');
  console.log(`Found ${postElements.length} list items in scroll content`);

  postElements.forEach((element, index) => {
    try {
      // Skip if this li doesn't look like a post (too small, no links)
      const allLinks = element.querySelectorAll('a');
      const allText = element.innerText;
      if (allLinks.length < 2 || !allText || allText.length < 20) {
        return; // Skip navigation items, etc.
      }

      // Generate a unique ID from the element's position and content
      const postId = `linkedin-saved-${Date.now()}-${index}`;

      // Extract post text - look for the main content div
      let postText = '';

      // Try to find the actual post content container
      // LinkedIn typically has the post content in specific areas
      const contentSelectors = [
        '[class*="feed-shared-update-v2__description"]',
        '[class*="feed-shared-text"]',
        '[class*="update-components-text"]',
        '[class*="attributed-text-segment-list"]',
        '[class*="break-words"]'
      ];

      for (const selector of contentSelectors) {
        const contentElem = element.querySelector(selector);
        if (contentElem) {
          let text = contentElem.innerText?.trim() || '';

          // Filter out unwanted patterns even from matched elements
          const lines = text.split('\n').filter(line => {
            const trimmed = line.trim();
            return trimmed.length > 0 &&
                   !trimmed.match(/^\d+(st|nd|rd|th)$/) &&
                   !trimmed.match(/^View\s+.*'s profile$/i) &&
                   !trimmed.match(/^View profile$/i) &&
                   !trimmed.includes('Follow') &&
                   !trimmed.includes('Visible to everyone') &&
                   !trimmed.match(/^\d+\s+(follower|connection)/i);
          });

          text = lines.join('\n').trim();

          // Only accept if it's substantial content
          if (text && text.length > 50 && text.length < 5000 &&
              !text.match(/^View\s+/i) && // Doesn't start with "View"
              !text.includes("View") || text.length > 100) { // Or if it has "View" it must be longer
            postText = text;
            break;
          }
        }
      }

      // Fallback: get all text but filter out common profile elements
      if (!postText) {
        const fullText = element.innerText || '';
        const lines = fullText.split('\n').filter(line => {
          const trimmed = line.trim();
          // Filter out profile information patterns more aggressively
          return trimmed.length > 20 &&
                 !trimmed.match(/^\d+(st|nd|rd|th)$/) && // "2nd", "1st" etc
                 !trimmed.match(/^View\s+.*'s profile$/i) && // "View X's profile"
                 !trimmed.match(/^View profile$/i) &&
                 !trimmed.includes('View') &&
                 !trimmed.includes('profile') &&
                 !trimmed.includes('Follow') &&
                 !trimmed.includes('@') && // Job titles with @
                 !trimmed.includes('•') &&
                 !trimmed.includes('Visible to everyone') &&
                 !trimmed.match(/^\d+\s+(follower|connection)/i) &&
                 trimmed.length < 500; // Individual lines shouldn't be too long
        });
        postText = lines.join('\n').trim();
      }

      // If still no meaningful content, mark as no text
      if (!postText || postText.length < 50) {
        postText = 'No text content';
      }

      // Extract author info - usually the first profile link
      let postAuthor = 'Unknown';
      let postAuthorId = 'unknown';
      const profileLinks = element.querySelectorAll('a[href*="/in/"]');
      if (profileLinks.length > 0) {
        const authorLink = profileLinks[0];
        let authorText = authorLink.innerText?.trim() || authorLink.getAttribute('aria-label') || 'Unknown';

        // Clean up author name - remove extra text like "View profile", connection degrees, etc.
        // Often the name is followed by newline and extra info
        const lines = authorText.split('\n');
        if (lines.length > 0) {
          // Take the first line which is usually the name
          postAuthor = lines[0].trim();

          // Additional cleanup - remove connection degrees if they're on same line
          postAuthor = postAuthor.replace(/\s*\d+(st|nd|rd|th)\s*$/i, '');
        } else {
          postAuthor = authorText;
        }

        const href = authorLink.getAttribute('href') || '';
        const matches = href.match(/\/in\/([^/?]+)/);
        postAuthorId = matches ? matches[1] : 'unknown';
      }

      // Extract post URL - look for activity or posts links
      let postUrl = '';

      // Try multiple patterns to find the actual post URL
      const activityLinks = element.querySelectorAll(
        'a[href*="/posts/"], a[href*="/activity-"], a[href*="urn:li:activity"], a[href*="/feed/update/"]'
      );

      if (activityLinks.length > 0) {
        // Find the most likely post link (not a profile link)
        for (const link of activityLinks) {
          const href = link.href || '';
          if (href && !href.includes('/in/') && !href.includes('/company/')) {
            postUrl = href;
            break;
          }
        }

        // Fallback to first activity link if no non-profile link found
        if (!postUrl && activityLinks.length > 0) {
          postUrl = activityLinks[0].href;
        }
      }

      // If still no post URL found, try to find any link with timestamp or permalink
      if (!postUrl) {
        const allPostLinks = element.querySelectorAll('a[href]');
        for (const link of allPostLinks) {
          const href = link.href || '';
          // Look for links that contain numbers (likely post IDs) and aren't profile/company pages
          if (href &&
              href.includes('linkedin.com') &&
              /\d{10,}/.test(href) &&
              !href.includes('/in/') &&
              !href.includes('/company/')) {
            postUrl = href;
            break;
          }
        }
      }

      // Last resort: use saved posts page with a note
      if (!postUrl) {
        postUrl = 'https://www.linkedin.com/my-items/saved-posts/';
      }

      // Extract timestamp
      let postCreatedAt = new Date();
      const timeElement = element.querySelector('time');
      if (timeElement) {
        const datetime = timeElement.getAttribute('datetime');
        if (datetime) {
          postCreatedAt = new Date(datetime);
        }
      }

      // Check for media
      const imageElements = element.querySelectorAll('img');
      const videoElements = element.querySelectorAll('video');

      // Filter out profile pictures and icons
      const mediaImages = Array.from(imageElements).filter(img => {
        const src = img.src || '';
        return src.includes('media') && !src.includes('profile') && !src.includes('icon');
      });

      const hasMedia = mediaImages.length > 0 || videoElements.length > 0;
      const mediaUrls = mediaImages.map(img => img.src).filter(Boolean);

      // Check for external links
      const allLinkElements = element.querySelectorAll('a[href]');
      const externalLinks = Array.from(allLinkElements).filter(link => {
        const href = link.href || '';
        return href &&
               !href.includes('linkedin.com') &&
               href.startsWith('http');
      });

      const hasLinks = externalLinks.length > 0;
      const linkUrls = externalLinks.map(link => link.href).filter(Boolean);

      posts.push({
        postId,
        postText,
        postAuthor,
        postAuthorId,
        postUrl,
        postCreatedAt,
        hasMedia,
        mediaUrls,
        hasLinks,
        linkUrls
      });

    } catch (error) {
      console.error('Error extracting post:', error);
    }
  });

  return posts;
}

/**
 * Scroll to load more posts
 */
async function scrollToLoadMore(maxScrolls = 10) {
  let scrollCount = 0;

  while (scrollCount < maxScrolls) {
    const currentHeight = document.body.scrollHeight;
    window.scrollTo(0, document.body.scrollHeight);

    // Wait for new content to load
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Check if new content loaded
    if (document.body.scrollHeight === currentHeight) {
      break;
    }

    scrollCount++;
  }

  console.log(`Scrolled ${scrollCount} times`);
}

/**
 * Listen for messages from popup
 */
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'extractPosts') {
    console.log('Extracting LinkedIn saved posts...');

    // Check if we're on the saved posts page
    if (!window.location.href.includes('linkedin.com/my-items/saved-posts')) {
      sendResponse({
        success: false,
        error: 'Please navigate to LinkedIn Saved Posts page first: https://www.linkedin.com/my-items/saved-posts/'
      });
      return true;
    }

    // Wait a bit for page to fully load, then scroll and extract
    setTimeout(() => {
      scrollToLoadMore(5).then(() => {
        const posts = extractSavedPosts();

        console.log(`Extracted ${posts.length} saved posts`);

        if (posts.length === 0) {
          sendResponse({
            success: false,
            error: 'No posts found. Please make sure the page is fully loaded and you have saved posts.'
          });
        } else {
          sendResponse({
            success: true,
            posts: posts
          });
        }
      }).catch((error) => {
        console.error('Error during extraction:', error);
        sendResponse({
          success: false,
          error: error.message || 'Failed to extract posts'
        });
      });
    }, 1000); // Wait 1 second for page to load

    return true; // Keep message channel open for async response
  }
});

// Signal that content script is ready
console.log('BookmarkX content script loaded and ready');
if (window.location.href.includes('linkedin.com')) {
  console.log('✓ Content script active on LinkedIn');
}
