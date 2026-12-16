const urls = [
  'https://promptsone.com/blog',
  'https://promptsone.com/blog/trending-couple-ai-image-prompts-chatgpt-gemini',
  'https://promptsone.com/blog/south-indian-bridal-traditional-saree-ai-prompts',
  'https://promptsone.com/blog/keep-exact-same-face-chatgpt-gemini-ai-images',
  'https://promptsone.com/blog/viral-9-16-vertical-ai-prompts-instagram-reels-shorts',
  'https://promptsone.com/blog/2d-anime-vs-watercolor-vs-charcoal-ai-art-styles',
  'https://promptsone.com/sitemap.xml'
];

async function check() {
  for (const u of urls) {
    try {
      const res = await fetch(u);
      const text = await res.text();
      console.log('URL:', u);
      console.log('  Status:', res.status, res.statusText);
      console.log('  Size:', Math.round(text.length / 1024), 'KB');
      const titleMatch = text.match(/<title>([^<]+)<\/title>/);
      if (titleMatch) console.log('  Title:', titleMatch[1]);
      const canonicalMatch = text.match(/rel="canonical" href="([^"]+)"/);
      if (canonicalMatch) console.log('  Canonical:', canonicalMatch[1]);
      console.log('--------------------------------------------------');
    } catch (e) {
      console.error('Error fetching', u, e.message);
    }
  }
}

check();
