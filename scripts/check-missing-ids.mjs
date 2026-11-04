import fs from 'fs';

const adminTs = fs.readFileSync('src/admin.ts', 'utf8');
const adminHtml = fs.readFileSync('admin.html', 'utf8');

// Find all $('some-id') or getElementById('some-id') or hide('some-id') or show('some-id') or setText('some-id') or setVal('some-id')
const idRegex = /(?:\$|getElementById|show|hide|setText|setVal|setContent)\(\s*['"]([a-zA-Z0-9_-]+)['"]/g;
const ids = new Set();
let m;
while ((m = idRegex.exec(adminTs)) !== null) {
  ids.add(m[1]);
}

// Check which IDs are neither in admin.html nor created dynamically in admin.ts
const notInHtml = [];
for (const id of ids) {
  const inHtml = adminHtml.includes(`id="${id}"`) || adminHtml.includes(`id='${id}'`);
  const inTs = adminTs.includes(`id="${id}"`) || adminTs.includes(`id='${id}'`) || adminTs.includes(`id=\\"${id}\\"`);
  if (!inHtml && !inTs) {
    notInHtml.push(id);
  }
}

console.log('Total element IDs queried in admin.ts:', ids.size);
console.log('IDs NOT found anywhere in admin.html or admin.ts templates:', JSON.stringify(notInHtml, null, 2));

