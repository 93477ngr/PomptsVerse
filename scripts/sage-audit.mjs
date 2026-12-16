import fs from 'fs';

const html = fs.readFileSync('index.html', 'utf8');

console.log('=== SAGE AUDIT HOMEPAGE FINDINGS INSPECTION ===\n');

// 1. Headings
const headings = [...html.matchAll(/<(h[1-6])[^>]*>([\s\S]*?)<\/\1>/gi)].map(m => ({
  tag: m[1].toLowerCase(),
  full: m[0],
  text: m[2].replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim()
}));
console.log('--- HEADINGS in index.html (Total: ' + headings.length + ') ---');
headings.forEach(h => console.log(`  <${h.tag}>: ${h.text.slice(0, 70)}`));

// Check H1s specifically
const h1s = headings.filter(h => h.tag === 'h1');
console.log(`\nFinding 1 - H1 headings count in index.html: ${h1s.length}`);
h1s.forEach(h => console.log('  H1: ' + h.text));

// Check heading skips (e.g. h1 -> h3, h2 -> h4)
console.log('\nFinding 10 - Heading hierarchy progression:');
let prevLevel = 1;
headings.forEach((h, i) => {
  const level = parseInt(h.tag[1], 10);
  if (level > prevLevel + 1) {
    console.log(`  [SKIP DETECTED at index ${i}] <h${prevLevel}> to <h${level}>: "${h.text.slice(0, 40)}"`);
  }
  prevLevel = level;
});

// 2. Images in index.html
const imgMatches = [...html.matchAll(/<img([^>]*)>/gi)];
console.log('\n--- IMAGES IN index.html (Total: ' + imgMatches.length + ') ---');
let missingDim = 0;
let missingAlt = 0;
let missingLazy = 0;
let nonWebp = 0;

imgMatches.forEach((m, idx) => {
  const attrs = m[1];
  const hasWidth = /width=/i.test(attrs);
  const hasHeight = /height=/i.test(attrs);
  const hasAlt = /alt=/i.test(attrs) && !/alt=[\"']\s*[\"']/.test(attrs);
  const hasLazy = /loading=[\"']?lazy[\"']?/i.test(attrs);
  const srcMatch = attrs.match(/src=[\"']([^\"']*)[\"']/i);
  const src = srcMatch ? srcMatch[1] : '';
  const isModern = /\.(webp|avif|svg)(\?.*)?$/i.test(src) || src.startsWith('data:image/svg');

  if (!hasWidth || !hasHeight) missingDim++;
  if (!hasAlt) missingAlt++;
  if (!hasLazy) missingLazy++;
  if (!isModern) nonWebp++;

  console.log(`  Img #${idx + 1}: src="${src.slice(0, 50)}" | dim=${hasWidth && hasHeight} | alt=${hasAlt} | lazy=${hasLazy} | modern=${isModern}`);
});

console.log(`\nFinding 2 - Images missing dimensions in index.html: ${missingDim}`);
console.log(`Finding 5 - Images missing lazy loading in index.html: ${missingLazy}`);
console.log(`Finding 9 - Images missing ALT in index.html: ${missingAlt}`);
console.log(`Finding 3 - Images not in modern format in index.html: ${nonWebp}`);

// 3. Render-blocking scripts
console.log('\n--- Finding 6 - SCRIPTS in <head> ---');
const headContent = html.match(/<head>([\s\S]*?)<\/head>/i)?.[1] || '';
const headScripts = [...headContent.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)];
headScripts.forEach((s, idx) => {
  const attrs = s[1];
  const isAsync = /async/i.test(attrs);
  const isDefer = /defer/i.test(attrs);
  const isModule = /type=[\"']module[\"']/i.test(attrs);
  const src = (attrs.match(/src=[\"']([^\"']*)[\"']/i) || [])[1] || '(inline)';
  const isBlocking = src !== '(inline)' && !isAsync && !isDefer && !isModule;
  console.log(`  Head Script #${idx + 1}: src="${src}" | async=${isAsync} | defer=${isDefer} | module=${isModule} | BLOCKING=${isBlocking}`);
});

// Also check scripts in body
const bodyContent = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1] || '';
const bodyScripts = [...bodyContent.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)];
console.log(`\n--- SCRIPTS in <body> (Total: ${bodyScripts.length}) ---`);
bodyScripts.forEach((s, idx) => {
  const attrs = s[1];
  const src = (attrs.match(/src=[\"']([^\"']*)[\"']/i) || [])[1] || '(inline)';
  console.log(`  Body Script #${idx + 1}: src="${src}" | attrs="${attrs.trim()}"`);
});

// 4. Form inputs missing labels
console.log('\n--- Finding 8 - FORM INPUTS in index.html ---');
const inputs = [...html.matchAll(/<(input|select|textarea)([^>]*)>/gi)];
let unlabeledInputs = 0;
inputs.forEach((inp, idx) => {
  const tag = inp[1];
  const attrs = inp[2];
  const id = (attrs.match(/id=[\"']([^\"']*)[\"']/i) || [])[1];
  const type = (attrs.match(/type=[\"']([^\"']*)[\"']/i) || [])[1] || 'text';
  const ariaLabel = /aria-label=/i.test(attrs);
  const ariaLabelledBy = /aria-labelledby=/i.test(attrs);
  const hasLabelFor = id ? new RegExp(`<label[^>]*for=[\"']${id}[\"']`, 'i').test(html) : false;
  const isHidden = type === 'hidden';
  const isLabeled = ariaLabel || ariaLabelledBy || hasLabelFor || isHidden;
  if (!isLabeled) unlabeledInputs++;
  console.log(`  Input #${idx + 1}: <${tag} type="${type}" id="${id || ''}"> | labeled=${isLabeled}`);
});
console.log(`Total unlabeled form inputs in index.html: ${unlabeledInputs}`);

// 5. Empty link labels
console.log('\n--- Finding 11 - EMPTY LINK LABELS in index.html ---');
const links = [...html.matchAll(/<a([^>]*)>([\s\S]*?)<\/a>/gi)];
let emptyLinks = 0;
links.forEach((l, idx) => {
  const attrs = l[1];
  const innerText = l[2].replace(/<[^>]*>/g, '').trim();
  const ariaLabel = (attrs.match(/aria-label=[\"']([^\"']*)[\"']/i) || [])[1];
  const title = (attrs.match(/title=[\"']([^\"']*)[\"']/i) || [])[1];
  const href = (attrs.match(/href=[\"']([^\"']*)[\"']/i) || [])[1] || '';
  const hasImgWithAlt = /<img[^>]*alt=[\"'][^\"']+[\"']/i.test(l[2]);
  const hasLabel = innerText || ariaLabel || title || hasImgWithAlt;
  if (!hasLabel) {
    emptyLinks++;
    console.log(`  Empty Link #${idx + 1}: href="${href}" | attrs="${attrs.trim()}" | inner="${l[2].trim().slice(0, 60)}"`);
  }
});
console.log(`Total empty link labels in index.html: ${emptyLinks}`);

// Inspecting Finding 5: images missing lazy loading
console.log('\n--- FINDING 5: IMAGES MISSING LAZY LOADING ---');
const app = fs.readFileSync('src/app.ts', 'utf8');

console.log('In index.html:');
[...html.matchAll(/<img([^>]*)>/gi)].forEach((m, i) => {
  if (!/loading=[\"']?lazy[\"']?/i.test(m[1])) {
    console.log(`  index.html Img #${i + 1}: ${m[0]}`);
  }
});

console.log('In src/app.ts:');
[...app.matchAll(/<img([^>]*)>/gi)].forEach((m, i) => {
  if (!/loading=[\"']?lazy[\"']?/i.test(m[1])) {
    console.log(`  src/app.ts Img #${i + 1}: ${m[0]}`);
  }
});

// Inspecting Finding 6 in dist/index.html
console.log('\n--- FINDING 6: SCRIPTS IN dist/index.html ---');
if (fs.existsSync('dist/index.html')) {
  const distHtml = fs.readFileSync('dist/index.html', 'utf8');
  const scripts = [...distHtml.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)];
  scripts.forEach((s, idx) => {
    const attrs = s[1];
    const src = (attrs.match(/src=[\"']([^\"']*)[\"']/i) || [])[1] || '(inline)';
    console.log(`  dist Script #${idx+1}: src="${src}" | attrs="${attrs.trim()}"`);
  });
}

// Finding 7: Non-focusable click handlers
console.log('\n--- FINDING 7: NON-FOCUSABLE CLICK HANDLERS ---');
const onclickMatchesHtml = [...html.matchAll(/<([a-z0-9]+)[^>]*onclick=[\"'][^\"']*[\"'][^>]*>/gi)];
console.log('In index.html: total elements with onclick =', onclickMatchesHtml.length);
let nonFocusableHtml = 0;
onclickMatchesHtml.forEach((m, idx) => {
  const tag = m[1].toLowerCase();
  const full = m[0];
  const isFocusable = tag === 'button' || tag === 'a' || tag === 'input' || tag === 'select' || /tabindex=[\"']0[\"']/i.test(full);
  if (!isFocusable) {
    nonFocusableHtml++;
    console.log(`  index.html non-focusable #${nonFocusableHtml}: <${tag}> ${full.slice(0, 90)}...`);
  }
});
console.log('index.html non-focusable onclick count:', nonFocusableHtml);

const onclickMatchesApp = [...app.matchAll(/<([a-z0-9]+)[^>]*onclick=\\?[\"'][^\"']*\\?[\"'][^>]*>/gi)];
console.log('In src/app.ts: total elements with onclick =', onclickMatchesApp.length);
let nonFocusableApp = 0;
onclickMatchesApp.forEach((m, idx) => {
  const tag = m[1].toLowerCase();
  const full = m[0];
  const isFocusable = tag === 'button' || tag === 'a' || tag === 'input' || tag === 'select' || /tabindex=[\"']0[\"']/i.test(full);
  if (!isFocusable) {
    nonFocusableApp++;
    if (nonFocusableApp <= 15) {
      console.log(`  app.ts non-focusable #${nonFocusableApp}: <${tag}> ${full.slice(0, 100)}...`);
    }
  }
});
console.log('app.ts non-focusable onclick count:', nonFocusableApp);

// Finding 8: Form inputs in view-home
console.log('\n--- FINDING 8: INPUTS IN view-home ---');
const homeMatch = html.match(/id=[\"']view-home[\"'][\s\S]*?(<div id=[\"']view-search[\"'])/i);
const homeHtml = homeMatch ? homeMatch[0] : '';
const homeInputs = [...homeHtml.matchAll(/<(input|select|textarea)([^>]*)>/gi)];
console.log('Total inputs inside view-home:', homeInputs.length);
homeInputs.forEach((inp, idx) => {
  const tag = inp[1];
  const attrs = inp[2];
  const id = (attrs.match(/id=[\"']([^\"']*)[\"']/i) || [])[1];
  const type = (attrs.match(/type=[\"']([^\"']*)[\"']/i) || [])[1] || 'text';
  const ariaLabel = (attrs.match(/aria-label=[\"']([^\"']*)[\"']/i) || [])[1];
  const hasLabel = /<label[^>]*for=/i.test(homeHtml);
  console.log(`  view-home input #${idx+1}: <${tag} type="${type}" id="${id}"> | aria-label="${ariaLabel || ''}"`);
});

// Finding 11: Empty link labels in index.html and src/app.ts
console.log('\n--- FINDING 11: LINKS IN index.html AND src/app.ts ---');
const allLinksHtml = [...html.matchAll(/<a([^>]*)>([\s\S]*?)<\/a>/gi)];
console.log('Total <a> in index.html =', allLinksHtml.length);
allLinksHtml.forEach((m, idx) => {
  const attrs = m[1];
  const inner = m[2].replace(/<[^>]*>/g, '').trim();
  const ariaLabel = (attrs.match(/aria-label=[\"']([^\"']*)[\"']/i) || [])[1];
  const title = (attrs.match(/title=[\"']([^\"']*)[\"']/i) || [])[1];
  const hasImgWithAlt = /<img[^>]*alt=[\"'][^\"']+[\"']/i.test(m[2]);
  if (!inner && !ariaLabel && !title && !hasImgWithAlt) {
    console.log(`  index.html EMPTY LINK #${idx+1}: <a ${attrs.trim()}> ${m[2].trim().slice(0, 50)}`);
  }
});

const allLinksApp = [...app.matchAll(/<a([^>]*)>([\s\S]*?)<\/a>/gi)];
console.log('Total <a> in src/app.ts =', allLinksApp.length);
allLinksApp.forEach((m, idx) => {
  const attrs = m[1];
  const inner = m[2].replace(/<[^>]*>/g, '').trim();
  const ariaLabel = (attrs.match(/aria-label=[\"']([^\"']*)[\"']/i) || [])[1];
  const title = (attrs.match(/title=[\"']([^\"']*)[\"']/i) || [])[1];
  const hasImgWithAlt = /<img[^>]*alt=[\"'][^\"']+[\"']/i.test(m[2]);
  if (!inner && !ariaLabel && !title && !hasImgWithAlt) {
    console.log(`  src/app.ts EMPTY LINK #${idx+1}: <a ${attrs.trim()}> ${m[2].trim().slice(0, 50)}`);
  }
});

console.log('\n--- ALL 25 <a> TAGS IN index.html ---');
allLinksHtml.forEach((m, idx) => {
  console.log(`  Link #${idx+1}: <a ${m[1]}> inner="${m[2].trim()}"`);
});

// Check links in dist/index.html
console.log('\n--- FINDING 11: LINKS IN dist/index.html ---');
if (fs.existsSync('dist/index.html')) {
  const dist = fs.readFileSync('dist/index.html', 'utf8');
  const links = [...dist.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)];
  console.log('dist/index.html links count:', links.length);
  let emptyDist = 0;
  links.forEach((l, i) => {
    const text = l[2].replace(/<[^>]*>/g, '').trim();
    const aria = (l[1].match(/aria-label=[\"']([^\"']*)[\"']/i) || [])[1];
    const title = (l[1].match(/title=[\"']([^\"']*)[\"']/i) || [])[1];
    const hasImgAlt = /<img[^>]*alt=[\"'][^\"']+[\"']/i.test(l[2]);
    const label = text || aria || title || hasImgAlt;
    if (!label) {
      emptyDist++;
      console.log(`  DIST EMPTY LINK #${emptyDist}: ${l[0].slice(0, 100)}`);
    }
  });
  console.log('Empty links in dist/index.html:', emptyDist);
}
