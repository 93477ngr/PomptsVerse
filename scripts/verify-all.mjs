import fs from 'fs';
import path from 'path';

console.log('================================================================');
console.log('  PROMPTONE SAGE SEO AUDIT REMEDIATION VERIFICATION REPORT');
console.log('================================================================\n');

function auditHtml(html, pageName) {
  const result = {};

  // 1. H1 Headings
  const h1Matches = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
  result.h1Count = h1Matches.length;
  result.h1Texts = h1Matches.map(m => m[1].replace(/<[^>]*>/g, '').trim());

  // 2, 3, 5, 9. Images
  const imgMatches = [...html.matchAll(/<img\b([^>]*)>/gi)];
  let missingDim = 0;
  let modernFormats = 0;
  let missingLazy = 0;
  let missingAlt = 0;

  imgMatches.forEach(m => {
    const attrs = m[1];
    const hasWidth = /width=/i.test(attrs);
    const hasHeight = /height=/i.test(attrs);
    const hasAlt = /alt=[\"'][^\"']+[\"']/i.test(attrs);
    const hasLazy = /loading=[\"']?lazy[\"']?/i.test(attrs);
    const isLcp = /id=[\"'](site-logo-img|detail-image)[\"']/i.test(attrs) || /fetchpriority=[\"']high[\"']/i.test(attrs);
    const srcMatch = attrs.match(/src=[\"']([^\"']*)[\"']/i);
    const src = srcMatch ? srcMatch[1] : '';
    const isModern = /\.(webp|avif|svg)(\?.*)?$/i.test(src) || src.includes('f_webp') || src.startsWith('data:image/svg');

    if (!hasWidth || !hasHeight) missingDim++;
    if (!hasAlt) missingAlt++;
    if (!hasLazy && !isLcp) missingLazy++;
    if (isModern) modernFormats++;
  });

  result.totalImages = imgMatches.length;
  result.missingDim = missingDim;
  result.missingAlt = missingAlt;
  result.missingLazy = missingLazy;
  result.modernFormats = modernFormats;

  // Also check <picture> tags with <source type="image/webp">
  const pictureWebp = (html.match(/<source[^>]*type=[\"']image\/webp[\"']/gi) || []).length;
  result.pictureWebp = pictureWebp;

  // 4. DOM Elements Count
  const allTags = [...html.matchAll(/<[a-zA-Z0-9-]+(?:\s|>)/g)];
  result.domElements = allTags.length;

  // 6. Render-blocking scripts in <head>
  const headMatch = html.match(/<head>([\s\S]*?)<\/head>/i);
  const head = headMatch ? headMatch[1] : '';
  const headScripts = [...head.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  let renderBlockingScripts = 0;
  headScripts.forEach(s => {
    const attrs = s[1];
    const srcMatch = attrs.match(/src=[\"']([^\"']*)[\"']/i);
    if (srcMatch && srcMatch[1]) {
      const isAsync = /async/i.test(attrs);
      const isDefer = /defer/i.test(attrs);
      const isModule = /type=[\"']module[\"']/i.test(attrs);
      if (!isAsync && !isDefer && !isModule) {
        renderBlockingScripts++;
      }
    }
  });
  result.renderBlockingScripts = renderBlockingScripts;

  // 7. Non-focusable click handlers
  const onclickMatches = [...html.matchAll(/<([a-zA-Z0-9-]+)\b([^>]*?onclick\s*=\s*[\"'][^\"']*?[\"'][^>]*?)>/gis)];
  let nonFocusableOnclick = 0;
  onclickMatches.forEach(m => {
    const tag = m[1].toLowerCase();
    const attrs = m[2];
    const isFocusable = tag === 'button' || tag === 'a' || tag === 'input' || tag === 'select' || /tabindex=/i.test(attrs);
    if (!isFocusable) {
      nonFocusableOnclick++;
    }
  });
  result.nonFocusableOnclick = nonFocusableOnclick;

  // 8. Form inputs missing labels
  const inputs = [...html.matchAll(/<(input|select|textarea)\b([^>]*)>/gi)];
  let unlabeledInputs = 0;
  inputs.forEach(inp => {
    const attrs = inp[2];
    const id = (attrs.match(/id=[\"']([^\"']*)[\"']/i) || [])[1];
    const type = (attrs.match(/type=[\"']([^\"']*)[\"']/i) || [])[1] || 'text';
    const ariaLabel = /aria-label=/i.test(attrs);
    const ariaLabelledBy = /aria-labelledby=/i.test(attrs);
    const hasLabelFor = id ? new RegExp(`<label[^>]*for=[\"']${id}[\"']`, 'i').test(html) : false;
    const isHidden = type === 'hidden';
    if (!ariaLabel && !ariaLabelledBy && !hasLabelFor && !isHidden) {
      unlabeledInputs++;
    }
  });
  result.unlabeledInputs = unlabeledInputs;

  // 10. Heading hierarchy skips
  const headings = [...html.matchAll(/<(h[1-6])\b[^>]*>([\s\S]*?)<\/\1>/gi)].map(m => ({
    level: parseInt(m[1][1], 10),
    text: m[2].replace(/<[^>]*>/g, '').trim()
  }));
  let skips = 0;
  let prevLevel = 1;
  headings.forEach(h => {
    if (h.level > prevLevel + 1) {
      skips++;
    }
    prevLevel = h.level;
  });
  result.headingSkips = skips;

  // 11. Empty link labels
  const links = [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)];
  let emptyLinks = 0;
  links.forEach(l => {
    const attrs = l[1];
    const innerText = l[2].replace(/<[^>]*>/g, '').trim();
    const ariaLabel = /aria-label=[\"'][^\"']+[\"']/i.test(attrs);
    const title = /title=[\"'][^\"']+[\"']/i.test(attrs);
    const hasAltImg = /<img[^>]*alt=[\"'][^\"']+[\"']/i.test(l[2]);
    if (!innerText && !ariaLabel && !title && !hasAltImg) {
      emptyLinks++;
    }
  });
  result.emptyLinks = emptyLinks;

  // 12. FAQ / Answer targeting Q&A count
  const faqSchema = (html.match(/\"@type\":\s*\"FAQPage\"/i) || []).length;
  const questionCount = (html.match(/\"@type\":\s*\"Question\"/gi) || []).length;
  result.faqSchema = faqSchema > 0;
  result.faqQuestions = questionCount;

  return result;
}

// 1. Audit Homepage (dist/index.html)
const distHome = fs.readFileSync('dist/index.html', 'utf8');
const homeAudit = auditHtml(distHome, 'Homepage (dist/index.html)');

console.log('--- HOMEPAGE (dist/index.html) AUDIT RESULTS ---');
console.log(`1.  H1 Headings:             ${homeAudit.h1Count} (Text: "${homeAudit.h1Texts[0]}")`);
console.log(`2.  Images Missing Dim:      ${homeAudit.missingDim}`);
console.log(`3.  Modern Format Sources:   ${homeAudit.pictureWebp} <picture> webp sources`);
console.log(`4.  DOM Element Count:       ${homeAudit.domElements} (Original audit: 5,935)`);
console.log(`5.  Images Missing Lazy:     ${homeAudit.missingLazy} (LCP logo prioritized without lazy)`);
console.log(`6.  Render-Blocking Scripts: ${homeAudit.renderBlockingScripts} (Head scripts deferred/async)`);
console.log(`7.  Non-focusable Handlers:  ${homeAudit.nonFocusableOnclick}`);
console.log(`8.  Unlabeled Form Inputs:   ${homeAudit.unlabeledInputs}`);
console.log(`9.  Images Missing ALT:      ${homeAudit.missingAlt}`);
console.log(`10. Heading Hierarchy Skips: ${homeAudit.headingSkips}`);
console.log(`11. Empty Link Labels:       ${homeAudit.emptyLinks}`);
console.log(`12. FAQ Schema / Q&A:        FAQPage=${homeAudit.faqSchema}, Questions=${homeAudit.faqQuestions}`);

// 2. Audit 10 Dynamic Prompt Pages
const sampleSlugs = [
  'alpine-elegance-anime',
  'anime-romance',
  'autumn-romance',
  'black-elegance',
  'blue-elegance-anime',
  'brothers-vibe',
  'cinematic-indian-romantic-couple-portrait',
  'college-vibes-4',
  'couples-vibes-3',
  'crimson-elegance'
];

console.log('\n--- 10 DYNAMIC PROMPT PAGES VALIDATION ---');
let all10Pass = true;
sampleSlugs.forEach((slug, idx) => {
  const pPath = `dist/prompt/${slug}/index.html`;
  if (!fs.existsSync(pPath)) {
    console.log(`  [FAIL] Missing file: ${pPath}`);
    all10Pass = false;
    return;
  }
  const pHtml = fs.readFileSync(pPath, 'utf8');
  const pAudit = auditHtml(pHtml, slug);
  const pass = pAudit.h1Count === 1 &&
               pAudit.missingDim === 0 &&
               pAudit.missingAlt === 0 &&
               pAudit.missingLazy === 0 &&
               pAudit.renderBlockingScripts === 0 &&
               pAudit.nonFocusableOnclick === 0 &&
               pAudit.unlabeledInputs === 0 &&
               pAudit.headingSkips === 0 &&
               pAudit.emptyLinks === 0;

  if (!pass) all10Pass = false;
  console.log(`  #${idx + 1} /prompt/${slug} => H1: ${pAudit.h1Count} ("${pAudit.h1Texts[0]?.slice(0, 30)}...") | MissingDim: ${pAudit.missingDim} | MissingAlt: ${pAudit.missingAlt} | MissingLazy: ${pAudit.missingLazy} | BlockingScripts: ${pAudit.renderBlockingScripts} | NonFocusable: ${pAudit.nonFocusableOnclick} | EmptyLinks: ${pAudit.emptyLinks} | STATUS: ${pass ? 'PASS' : 'FAIL'}`);
});

console.log(`\nAll 10 dynamic prompt pages pass all SEO criteria: ${all10Pass ? 'YES (100% PASS)' : 'NO'}`);

// Also check /docs for FAQ
const docsHtml = fs.readFileSync('dist/docs/index.html', 'utf8');
const docsAudit = auditHtml(docsHtml, '/docs');
console.log(`\n/docs validation => FAQPage: ${docsAudit.faqSchema} | Questions count: ${docsAudit.faqQuestions} | STATUS: ${docsAudit.faqQuestions === 8 ? 'PASS' : 'FAIL'}`);
