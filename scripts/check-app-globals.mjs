import fs from 'fs';

const html = fs.readFileSync('index.html', 'utf8');
const appTs = fs.readFileSync('src/app.ts', 'utf8');
const routerTs = fs.readFileSync('src/router.ts', 'utf8');

const regex = /onclick=["']([a-zA-Z0-9_]+)\(/g;
let m;
const handlers = new Set();
while ((m = regex.exec(html)) !== null) {
  handlers.add(m[1]);
}

const missing = [];
for (const h of handlers) {
  const isAttached = appTs.includes(`w.${h} =`) || 
                     appTs.includes(`window.${h} =`) || 
                     appTs.includes(`w['${h}'] =`) ||
                     routerTs.includes(`window.${h} =`) ||
                     routerTs.includes(`(window as any).${h} =`);
  if (!isAttached) {
    missing.push(h);
  }
}

console.log('Total onclick handlers in index.html:', handlers.size);
console.log('Handlers missing from window globals:', missing);

