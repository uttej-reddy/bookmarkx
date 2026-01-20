// Popup script for BookmarkX extension

const syncBtn = document.getElementById('syncBtn');
const statusDiv = document.getElementById('status');
const apiUrlInput = document.getElementById('apiUrl');
const savedIndicator = document.getElementById('savedIndicator');

// Load saved API URL
chrome.storage.sync.get(['apiUrl'], (result) => {
  if (result.apiUrl) {
    apiUrlInput.value = result.apiUrl;
  } else {
    apiUrlInput.value = 'http://localhost:3000';
  }
});

// Save API URL when changed
apiUrlInput.addEventListener('input', () => {
  const apiUrl = apiUrlInput.value.trim();
  chrome.storage.sync.set({ apiUrl }, () => {
    savedIndicator.style.display = 'block';
    setTimeout(() => {
      savedIndicator.style.display = 'none';
    }, 2000);
  });
});

// Update status message
function setStatus(message, type = 'info') {
  statusDiv.className = `status ${type}`;
  statusDiv.textContent = message;
}

// Sync button click handler
syncBtn.addEventListener('click', async () => {
  syncBtn.disabled = true;
  setStatus('Extracting posts from LinkedIn...', 'info');

  try {
    // Get current tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab || !tab.url) {
      setStatus('Cannot access current tab. Please refresh the page.', 'error');
      syncBtn.disabled = false;
      return;
    }

    if (!tab.url.includes('linkedin.com')) {
      setStatus('Please open LinkedIn saved posts page first', 'error');
      syncBtn.disabled = false;
      return;
    }

    // First, try to inject the content script if it's not loaded
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['scripts/content.js']
      });
      console.log('Content script injected');
    } catch (e) {
      // Script might already be loaded, that's okay
      console.log('Content script already loaded or error:', e.message);
    }

    // Wait a moment for script to initialize
    await new Promise(resolve => setTimeout(resolve, 100));

    // Send message to content script to extract posts
    chrome.tabs.sendMessage(tab.id, { action: 'extractPosts' }, async (response) => {
      if (chrome.runtime.lastError) {
        setStatus('Error: Please refresh the LinkedIn page and try again', 'error');
        console.error('Message error:', chrome.runtime.lastError);
        syncBtn.disabled = false;
        return;
      }

      if (!response.success) {
        setStatus(response.error, 'error');
        syncBtn.disabled = false;
        return;
      }

      const posts = response.posts;

      if (posts.length === 0) {
        setStatus('No saved posts found', 'info');
        syncBtn.disabled = false;
        return;
      }

      setStatus(`Found ${posts.length} posts. Syncing to BookmarkX...`, 'info');

      // Get API URL
      const { apiUrl } = await chrome.storage.sync.get(['apiUrl']);
      const baseUrl = apiUrl || 'http://localhost:3000';

      // Get session cookies for authentication
      const cookies = await chrome.cookies.getAll({ url: baseUrl });
      const sessionCookie = cookies.find(c => c.name.includes('session') || c.name.includes('authjs'));

      // Send posts to API
      try {
        const response = await fetch(`${baseUrl}/api/linkedin/sync`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(sessionCookie ? { 'Cookie': `${sessionCookie.name}=${sessionCookie.value}` } : {})
          },
          credentials: 'include',
          body: JSON.stringify({ posts })
        });

        const result = await response.json();

        if (!response.ok) {
          if (response.status === 401) {
            setStatus('Please log in to BookmarkX first', 'error');
          } else {
            setStatus(`Error: ${result.error || 'Sync failed'}`, 'error');
          }
          syncBtn.disabled = false;
          return;
        }

        setStatus(
          `✓ Synced! ${result.postsAdded} new, ${result.postsUpdated} updated`,
          'success'
        );
      } catch (error) {
        setStatus(`Network error: ${error.message}`, 'error');
      }

      syncBtn.disabled = false;
    });

  } catch (error) {
    setStatus(`Error: ${error.message}`, 'error');
    syncBtn.disabled = false;
  }
});
