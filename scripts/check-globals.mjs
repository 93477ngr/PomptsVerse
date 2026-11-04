import fs from 'fs';

const adminTs = fs.readFileSync('src/admin.ts', 'utf8');
const adminHtml = fs.readFileSync('admin.html', 'utf8');

const regex = /on(?:click|submit|change|input)=["']([a-zA-Z0-9_]+)\(/g;
const handlers = new Set();
let m;
while ((m = regex.exec(adminTs)) !== null) {
  handlers.add(m[1]);
}
while ((m = regex.exec(adminHtml)) !== null) {
  handlers.add(m[1]);
}

const missing = [];
for (const h of handlers) {
  const isAttached = adminTs.includes(`w.${h} =`) || 
                     adminTs.includes(`(window as any).${h} =`) ||
                     adminTs.includes(`window.${h} =`);
  if (!isAttached) {
    missing.push(h);
  }
}
console.log('Total handlers found:', handlers.size);
console.log('MISSING from window globals:', JSON.stringify(missing, null, 2));

