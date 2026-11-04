import fs from 'fs';

const adminHtml = fs.readFileSync('admin.html', 'utf8');
const adminTs = fs.readFileSync('src/admin.ts', 'utf8');

// Find all switch cases in renderSection
const switchMatch = adminTs.match(/switch\s*\(section\)\s*\{([\s\S]*?)\}/);
const cases = [];
const caseRegex = /case\s*['"]([a-zA-Z0-9_-]+)['"]:/g;
let m;
while ((m = caseRegex.exec(switchMatch[1])) !== null) {
  cases.push(m[1]);
}

console.log('Sections in renderSection:', cases);

const missingNavButtons = [];
for (const sec of cases) {
  const expectedId = `nav-${sec}`;
  if (!adminHtml.includes(`id="${expectedId}"`) && !adminHtml.includes(`id='${expectedId}'`)) {
    missingNavButtons.push(sec);
  }
}
console.log('Sections MISSING nav button in admin.html:', missingNavButtons);

