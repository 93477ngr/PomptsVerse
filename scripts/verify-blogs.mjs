import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

const blogSlugs = [
  'trending-couple-ai-image-prompts-chatgpt-gemini',
  'south-indian-bridal-traditional-saree-ai-prompts',
  'keep-exact-same-face-chatgpt-gemini-ai-images',
  'viral-9-16-vertical-ai-prompts-instagram-reels-shorts',
  '2d-anime-vs-watercolor-vs-charcoal-ai-art-styles',
  'best-chatgpt-prompts-for-viral-instagram-reels-content-creation',
  'prompt-engineering-guide-chatgpt-gemini-claude'
];

console.log('--- BLOG LISTING PAGE VERIFICATION (dist/blog/index.html) ---');
const blogListHtml = readFileSync('dist/blog/index.html', 'utf8');
console.log('Canonical URL:', blogListHtml.includes('rel="canonical" href="https://promptsone.com/blog"') ? '✅ MATCH (https://promptsone.com/blog)' : '❌ MISMATCH');
console.log('Title:', blogListHtml.includes('<title>Blog &amp; Prompting Guides | PromptsOne</title>') || blogListHtml.includes('<title>Blog & Prompting Guides | PromptsOne</title>') ? '✅ MATCH' : '❌ MISMATCH');

let allFoundInList = true;
for (const slug of blogSlugs) {
  const hasLink = blogListHtml.includes(`/blog/${slug}`);
  if (!hasLink) {
    console.log(`❌ Missing link in blog list for: ${slug}`);
    allFoundInList = false;
  }
}
if (allFoundInList) {
  console.log(`✅ All ${blogSlugs.length} blog post cards are pre-rendered into dist/blog/index.html!`);
}

console.log('\n--- INDIVIDUAL BLOG POST PAGES VERIFICATION ---');
for (const slug of blogSlugs) {
  const filePath = join('dist', 'blog', slug, 'index.html');
  if (!existsSync(filePath)) {
    console.log(`❌ File missing: ${filePath}`);
    continue;
  }
  const html = readFileSync(filePath, 'utf8');
  const canonicalOk = html.includes(`rel="canonical" href="https://promptsone.com/blog/${slug}"`);
  const hasH1 = html.includes('<h1');
  const hasBlogPosting = html.includes('"@type": "BlogPosting"');
  const hasBreadcrumbs = html.includes('"@type": "BreadcrumbList"');
  const hasContent = html.includes('id="blog-detail-content"') && html.length > 50000;
  
  console.log(`[${slug}]`);
  console.log(`  - File exists: ✅ (${Math.round(html.length / 1024)} KB)`);
  console.log(`  - Self-referencing Canonical: ${canonicalOk ? '✅' : '❌'}`);
  console.log(`  - H1 Tag: ${hasH1 ? '✅' : '❌'}`);
  console.log(`  - BlogPosting Schema: ${hasBlogPosting ? '✅' : '❌'}`);
  console.log(`  - Breadcrumbs Schema: ${hasBreadcrumbs ? '✅' : '❌'}`);
  console.log(`  - Rich Pre-rendered Content: ${hasContent ? '✅' : '❌'}`);
}
