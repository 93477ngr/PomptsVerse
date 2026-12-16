import fs from 'fs';

const checkDirs = [
  'dist/girls-prompts',
  'dist/anime',
  'dist/boys-prompts',
  'dist/blog',
  'dist/collections',
  'dist/contact',
  'dist/couple-prompts',
  'dist/trending',
  'dist/about',
  'dist/cookies',
  'dist/docs',
  'dist/privacy',
  'dist/terms'
];

checkDirs.forEach(d => {
  const p = d + '/index.html';
  if (fs.existsSync(p)) {
    const html = fs.readFileSync(p, 'utf8');
    const title = html.match(/<title>(.*?)<\/title>/i)?.[1];
    const canonical = html.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']*)["']/i)?.[1] ||
                      html.match(/<link[^>]*href=["']([^"']*)["'][^>]*rel=["']canonical["']/i)?.[1];
    const h1 = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1]?.replace(/<[^>]*>/g, '').trim();
    const activeView = html.match(/<div id="view-([^"]*)" class="view-panel"/i)?.[1];
    console.log(`${d} =>\n  canonical: ${canonical}\n  H1: ${h1}\n  Title: ${title}\n  ActiveView: ${activeView}\n`);
  }
});
