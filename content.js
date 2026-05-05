function extractArticleText() {
  const body = document.body.cloneNode(true);

  // Remove non-content elements
  const noiseSelectors = [
    'script', 'style', 'noscript', 'nav', 'footer', 'header', 'aside',
    'iframe', 'form', 'button', 'input', 'select', 'textarea',
    '[role="navigation"]', '[role="banner"]', '[role="complementary"]',
    '[role="search"]', '[role="dialog"]',
    '.sidebar', '.nav', '.navigation', '.menu', '.footer', '.header',
    '.advertisement', '.ad', '.ads', '.social', '.share', '.comment',
    '.comments', '.related', '.recommended', '.newsletter', '.popup',
    '.cookie', '.banner', '.promo', '#sidebar', '#footer', '#header',
    '#nav', '#navigation', '#menu', '#comments'
  ];

  noiseSelectors.forEach(sel => {
    body.querySelectorAll(sel).forEach(el => el.remove());
  });

  // Try semantic article containers first
  const articleSelectors = [
    'article',
    'main',
    '[role="main"]',
    '[itemprop="articleBody"]',
    '.post-content',
    '.article-content',
    '.article-body',
    '.entry-content',
    '.story-body',
    '.story-content',
    '.post-body',
    '.content-body',
    '.article__body',
    '.article-text',
    '#article-body',
    '#post-content',
    '#content'
  ];

  for (const sel of articleSelectors) {
    const el = body.querySelector(sel);
    if (el) {
      const text = cleanText(el.textContent);
      if (text.length > 300) return text;
    }
  }

  // Fallback: collect paragraphs with meaningful content
  const paragraphs = Array.from(body.querySelectorAll('p'))
    .map(p => p.textContent.trim())
    .filter(t => t.length > 40);

  if (paragraphs.length >= 3) {
    const text = paragraphs.join(' ');
    if (text.length > 300) return cleanText(text);
  }

  // Last resort: full body text
  return cleanText(body.textContent);
}

function cleanText(raw) {
  return raw
    .replace(/\s+/g, ' ')
    .replace(/\n+/g, ' ')
    .trim();
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'extractText') {
    try {
      const text = extractArticleText();
      sendResponse({ text, error: null });
    } catch (e) {
      sendResponse({ text: null, error: e.message });
    }
  }
  return true;
});
