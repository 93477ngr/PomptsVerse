/**
 * Single centralized Cloudinary delivery URL builder for cloud name "o2pfmu7m".
 *
 * - Maps untransformed "o2pfmu7m" image URLs to a small fixed set of presets
 *   (`thumb`, `card`, `hero`) using `f_auto,q_auto` so Cloudinary reuses cached
 *   derivatives and avoids per-render transformation proliferation.
 * - Passes already-transformed URLs, other cloud names, local paths, and
 *   non-Cloudinary URLs through unchanged.
 */

export const CLOUDINARY_CLOUD_NAME = 'o2pfmu7m';

/** @type {Readonly<Record<'thumb' | 'card' | 'hero', string>>} */
export const CLOUDINARY_PRESETS = Object.freeze({
  thumb: 'f_auto,q_auto,c_limit,w_240',
  card: 'f_auto,q_auto,c_limit,w_640',
  hero: 'f_auto,q_auto,c_limit,w_1200'
});

const O2_UPLOAD_RE = /^(https?:\/\/res\.cloudinary\.com\/o2pfmu7m\/(?:image|video|raw)\/upload\/)(.+)$/i;
const TRANSFORM_TOKEN_RE = /(?:^|,)(?:f_|q_|w_|h_|c_|g_|ar_|e_|l_|o_|r_|b_|bo_|dpr_|fl_|t_)/i;

/**
 * Normalize legacy numeric widths or preset strings to one of the 3 fixed presets.
 * @param {'thumb' | 'card' | 'hero' | number | undefined} presetOrWidth
 * @returns {'thumb' | 'card' | 'hero'}
 */
export function resolveCloudinaryPreset(presetOrWidth = 'card') {
  if (presetOrWidth === 'thumb' || presetOrWidth === 'card' || presetOrWidth === 'hero') {
    return presetOrWidth;
  }
  if (typeof presetOrWidth === 'number' && Number.isFinite(presetOrWidth)) {
    if (presetOrWidth <= 260) return 'thumb';
    if (presetOrWidth <= 720) return 'card';
    return 'hero';
  }
  return 'card';
}

/**
 * Build a standardized Cloudinary delivery URL for cloud name "o2pfmu7m".
 * - Passes non-Cloudinary URLs, other cloud names, and local URLs through unchanged.
 * - Passes already-transformed "o2pfmu7m" URLs through unchanged.
 * - Applies only one of the fixed presets (`thumb`, `card`, `hero`) to raw "o2pfmu7m" URLs.
 *
 * @param {string} url
 * @param {'thumb' | 'card' | 'hero' | number} [presetOrWidth='card']
 * @returns {string}
 */
export function buildCloudinaryUrl(url, presetOrWidth = 'card') {
  if (!url || typeof url !== 'string') return url;
  let clean = url.trim();
  if (!clean) return url;

  const match = clean.match(O2_UPLOAD_RE);
  if (!match) {
    // Non-o2pfmu7m, other cloud name, relative/local path, or non-Cloudinary URL -> unchanged
    return url;
  }

  let [, prefix, remainder] = match;
  if (prefix.startsWith('http://')) {
    prefix = 'https://' + prefix.slice(7);
  }

  // Detect if URL already has a Cloudinary transformation segment before version/publicId
  const firstSegment = remainder.split('/')[0] || '';
  if (!/^v\d+$/i.test(firstSegment) && TRANSFORM_TOKEN_RE.test(firstSegment)) {
    // Already-transformed URL -> pass through unchanged (enforcing https for o2pfmu7m)
    return prefix + remainder;
  }

  const presetKey = resolveCloudinaryPreset(presetOrWidth);
  const transform = CLOUDINARY_PRESETS[presetKey];
  return `${prefix}${transform}/${remainder}`;
}
