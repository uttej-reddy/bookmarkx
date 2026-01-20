// Background service worker for BookmarkX extension

chrome.runtime.onInstalled.addListener(() => {
  console.log('BookmarkX extension installed');

  // Set default API URL
  chrome.storage.sync.get(['apiUrl'], (result) => {
    if (!result.apiUrl) {
      chrome.storage.sync.set({ apiUrl: 'http://localhost:3000' });
    }
  });
});

// Handle messages from content scripts or popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Background received message:', request);
  return true;
});
