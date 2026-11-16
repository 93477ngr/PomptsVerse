import { readFileSync } from 'fs';
import { join } from 'path';

const p = join(process.env.USERPROFILE, '.config', 'configstore', 'firebase-tools.json');
const config = JSON.parse(readFileSync(p, 'utf8'));
const token = config.tokens.access_token;

function generateSlug(text) {
  if (!text) return '';
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function backfill() {
  console.log('Fetching all prompts from Firestore...');
  let allDocs = [];
  let pageToken = '';
  do {
    const url = 'https://firestore.googleapis.com/v1/projects/promptsverse-ai/databases/(default)/documents/prompts?pageSize=300' + (pageToken ? '&pageToken=' + pageToken : '');
    const res = await fetch(url, { headers: { Authorization: 'Bearer ' + token } });
    const data = await res.json();
    if (data.documents) allDocs.push(...data.documents);
    pageToken = data.nextPageToken;
  } while (pageToken);

  console.log(`Found ${allDocs.length} prompt documents.`);

  const usedSlugs = new Map(); // slug -> count
  let updatedCount = 0;
  let alreadyHasSlugCount = 0;

  for (const doc of allDocs) {
    const docId = doc.name.split('/').pop();
    const fields = doc.fields || {};
    const title = fields.title?.stringValue || '';
    const currentSlug = fields.slug?.stringValue;

    let baseSlug = generateSlug(title) || `prompt-${docId.slice(0, 8)}`;
    
    // Ensure uniqueness
    let finalSlug = baseSlug;
    let counter = usedSlugs.get(baseSlug) || 0;
    if (counter > 0) {
      finalSlug = `${baseSlug}-${counter + 1}`;
    }
    usedSlugs.set(baseSlug, counter + 1);

    if (currentSlug && currentSlug === finalSlug) {
      alreadyHasSlugCount++;
      continue;
    }

    // Patch document with slug
    const patchUrl = `https://firestore.googleapis.com/v1/${doc.name}?updateMask.fieldPaths=slug`;
    const patchRes = await fetch(patchUrl, {
      method: 'PATCH',
      headers: {
        'Authorization': 'Bearer ' + token,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        fields: {
          slug: { stringValue: finalSlug }
        }
      })
    });

    if (patchRes.ok) {
      updatedCount++;
      if (updatedCount % 20 === 0 || updatedCount === allDocs.length) {
        console.log(`Updated ${updatedCount}/${allDocs.length} prompts... (e.g. "${title}" -> "${finalSlug}")`);
      }
    } else {
      const err = await patchRes.text();
      console.error(`Failed to update ${docId}:`, err);
    }
  }

  console.log(`Backfill finished! Successfully updated ${updatedCount} prompts. ${alreadyHasSlugCount} already had correct slug.`);
}

backfill().catch(console.error);
