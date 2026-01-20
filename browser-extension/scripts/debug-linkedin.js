// Debug script to help identify LinkedIn post selectors
// Run this in the browser console on LinkedIn saved posts page

console.log('🔍 LinkedIn DOM Inspector');
console.log('========================\n');

// Check various possible post container selectors
const selectors = [
  '[data-id^="urn:li:activity:"]',
  'article.feed-shared-update-v2',
  '[data-urn*="activity"]',
  'div.feed-shared-update-v2',
  'li.occludable-update',
  '[data-occludable-update-id]',
  'div.update-components-update',
  'div[data-id*="activity"]',
  'article',
  '.feed-shared-update-v2__description-wrapper'
];

console.log('Testing selectors:');
selectors.forEach(selector => {
  const elements = document.querySelectorAll(selector);
  console.log(`${selector}: ${elements.length} elements`);
  if (elements.length > 0) {
    console.log('  ✓ Found elements!');
    console.log('  First element:', elements[0]);
  }
});

console.log('\n📦 All article elements:');
const articles = document.querySelectorAll('article');
console.log(`Found ${articles.length} <article> tags`);
if (articles.length > 0) {
  console.log('First article:', articles[0]);
  console.log('First article classes:', articles[0].className);
  console.log('First article data attributes:', [...articles[0].attributes]
    .filter(attr => attr.name.startsWith('data-'))
    .map(attr => `${attr.name}="${attr.value}"`));
}

console.log('\n📝 Potential post text elements:');
const textSelectors = [
  '.feed-shared-update-v2__description',
  '.feed-shared-text',
  '.break-words',
  '[data-test-id*="description"]',
  '.update-components-text'
];

textSelectors.forEach(selector => {
  const elements = document.querySelectorAll(selector);
  if (elements.length > 0) {
    console.log(`${selector}: ${elements.length} elements`);
    console.log('  Sample text:', elements[0].innerText?.substring(0, 50) + '...');
  }
});

console.log('\n👤 Potential author elements:');
const authorSelectors = [
  '.feed-shared-actor__name',
  '.update-components-actor__name',
  '[data-test-id*="actor-name"]',
  'a.app-aware-link span[aria-hidden="true"]'
];

authorSelectors.forEach(selector => {
  const elements = document.querySelectorAll(selector);
  if (elements.length > 0) {
    console.log(`${selector}: ${elements.length} elements`);
    console.log('  Sample name:', elements[0].innerText);
  }
});

console.log('\n🕐 Potential timestamp elements:');
const timeElements = document.querySelectorAll('time');
console.log(`Found ${timeElements.length} <time> elements`);
if (timeElements.length > 0) {
  console.log('First time element:', timeElements[0]);
  console.log('  datetime:', timeElements[0].getAttribute('datetime'));
  console.log('  text:', timeElements[0].innerText);
}

console.log('\n📸 Potential media elements:');
const images = document.querySelectorAll('img[src*="media"]');
const videos = document.querySelectorAll('video');
console.log(`Images: ${images.length}`);
console.log(`Videos: ${videos.length}`);

console.log('\n✅ INSTRUCTIONS:');
console.log('1. Look for selectors that found elements (marked with ✓)');
console.log('2. Copy this output');
console.log('3. Share with developer to update the content script');
