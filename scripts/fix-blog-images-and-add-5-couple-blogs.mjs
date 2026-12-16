import { readFileSync } from 'fs';
import { join } from 'path';

const configPath = join(process.env.USERPROFILE, '.config', 'configstore', 'firebase-tools.json');
const firebaseToolsConfig = JSON.parse(readFileSync(configPath, 'utf8'));
const token = firebaseToolsConfig.tokens.access_token;

const BASE_API = 'https://firestore.googleapis.com/v1/projects/promptsverse-ai/databases/(default)/documents/blogs';
const CLD_COVER = 'https://res.cloudinary.com/o2pfmu7m/image/upload/c_fill,g_auto,w_1200,h_675,f_auto,q_auto/';
const CLD_CARD = 'https://res.cloudinary.com/o2pfmu7m/image/upload/f_auto,q_auto,w_800/';

// Clean 16:9 face-aware Cloudinary covers mapped from real PromptsOne gallery prompts
const existingCoverMap = {
  'prompt-engineering-guide-chatgpt-gemini-claude': CLD_COVER + 'v1793335432/1000292924_l8qku2.png',
  'trending-couple-ai-image-prompts-chatgpt-gemini': CLD_COVER + 'v1793600607/1000011084_t5ytq4.png',
  'south-indian-bridal-traditional-saree-ai-prompts': CLD_COVER + 'v1793610202/1000293830_irmuok.jpg',
  'keep-exact-same-face-chatgpt-gemini-ai-images': CLD_COVER + 'v1785833088/1000210950_weumxk.png',
  '2d-anime-vs-watercolor-vs-charcoal-ai-art-styles': CLD_COVER + 'v1795009295/1000298002_rcosyx.jpg',
  'best-boys-ai-portrait-streetwear-prompts-chatgpt-gemini': CLD_COVER + 'v1793608309/1000293810_xgnwes.jpg',
  'aesthetic-girls-ai-photo-editing-prompts-solo-portraits': CLD_COVER + 'v1795866357/1000300809_vf66jq.jpg',
  'indian-festival-ai-photo-prompts-diwali-holi-ganesh': CLD_COVER + 'v1794547515/1000296779_qjl94g.jpg',
  'viral-9-16-vertical-ai-prompts-instagram-reels-shorts': CLD_COVER + 'v1793703449/1000294169_kh9uk2.jpg',
  'chatgpt-gpt4o-vs-google-gemini-ai-image-generation-comparison': CLD_COVER + 'v1794835025/1000297587_sn1dlz.jpg',
  'negative-prompts-cheatsheet-fix-ai-hands-eyes-faces': CLD_COVER + 'v1793606286/1000011108_esp1dz.jpg',
  'cinematic-lighting-camera-lens-keywords-ai-photography': CLD_COVER + 'v1793611141/1000293838_wpq1jd.jpg',
  'ai-linkedin-corporate-headshot-prompts-from-selfie': CLD_COVER + 'v1793439129/1000268924_r44jat.jpg',
  'vintage-polaroid-retro-film-ai-photo-prompts': CLD_COVER + 'v1793515260/1000269280_lscxmk.jpg',
  'how-to-write-viral-chatgpt-prompts-instagram-captions-hooks': CLD_COVER + 'v1793849857/1000294643_mla6w6.jpg'
};

function showcaseCard(imgId, title, slug, caption) {
  return `
  <div class="my-5 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 shadow-sm">
    <div class="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
      <div class="sm:col-span-5">
        <a href="/prompt/${slug}" class="block rounded-xl overflow-hidden border border-slate-200 bg-white">
          <img src="${CLD_CARD + imgId}" alt="${title}" width="400" height="500" loading="lazy" decoding="async" class="w-full h-56 sm:h-64 object-cover object-top hover:scale-105 transition duration-300" />
        </a>
      </div>
      <div class="sm:col-span-7 space-y-2.5">
        <span class="inline-block text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">PromptsOne Verified Style</span>
        <h3 class="text-lg font-extrabold text-slate-900 leading-snug">${title}</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">${caption}</p>
        <div class="pt-1">
          <a href="/prompt/${slug}" class="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-slate-900 hover:bg-emerald-600 px-3.5 py-2 rounded-xl transition">Open Full Prompt &rarr;</a>
        </div>
      </div>
    </div>
  </div>`;
}

const newCoupleBlogs = [
  {
    slug: 'south-indian-wedding-pre-wedding-couple-ai-prompts',
    title: 'South Indian Wedding & Pre-Wedding Couple AI Prompts (2026)',
    seoTitle: 'South Indian Wedding Couple AI Prompts | PromptsOne',
    seoDesc: 'Generate royal South Indian wedding, sindoor ceremony, and pre-wedding save-the-date couple AI portraits in ChatGPT & Gemini without altering your real faces.',
    seoKeywords: 'south indian wedding couple ai prompt, telugu pre wedding ai image prompt, sindoor couple prompt chatgpt, wedding invite ai poster prompt, gemini wedding couple photo',
    author: 'PromptsOne Editorial',
    category: 'Tutorials',
    readingTime: '7 min read',
    status: 'published',
    featuredImage: CLD_COVER + 'v1796736334/1000302278_dwykqu.jpg',
    summary: 'Design museum-grade South Indian bridal mandap portraits, sacred sindoor moments, and double-exposure wedding invitation posters using verified couple prompts.',
    contentHTML: `
    <p class="lead text-base sm:text-lg text-slate-700 leading-relaxed font-normal mb-6">
      Traditional Indian wedding photography carries rich rituals—the glow of silk Kanjivaram zari, fresh white jasmine garlands (gajra), sacred vermilion sindoor, and warm temple lamp light. With modern multimodal image models like ChatGPT GPT-4o and Google Gemini, couples can now preview bridal themes, craft save-the-date posters, or reimagine candid pre-wedding shoots directly from two casual selfies.
    </p>

    <p class="text-slate-700 leading-relaxed mb-6">
      The biggest challenge with wedding AI generation is avoiding generic mannequin faces and cluttered backgrounds. Every prompt below pairs authentic cultural wardrobe descriptors from our <a href="/couple-prompts" class="text-emerald-600 font-semibold hover:underline">Couple Prompts Library</a> with strict dual-face preservation rules.
    </p>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">01.</span> Royal Mandap Ceremony &amp; Floral Garland Frames
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      When generating ceremony photos, instruct the AI to use shallow 85mm depth of field so cascading marigold and jasmine garlands look dreamy behind the couple while temple jewelry embroidery stays razor sharp.
    </p>

    ${showcaseCard(
      'v1796736334/1000302278_dwykqu.jpg',
      'Wedding Bliss-Couple (Mandap Silk Portrait)',
      'wedding-bliss-couple',
      'Warm South Indian wedding two-shot featuring intricate Kanjivaram silk borders, antique gold jewelry, and authentic festive ceremony bokeh.'
    )}

    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 1: South Indian Mandap Wedding Couple Portrait</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">9:16 Vertical</span>
      </div>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Ultra-realistic 8K cinematic South Indian wedding couple portrait photographed during an intimate traditional mandap ceremony.
Bride: Wearing a deep crimson and antique-gold Kanjivaram silk saree, braided dark hair adorned with dense fresh white jasmine flowers, gold temple haram necklace, jhumkas, delicate nose ring, and subtle red bindi. Shy joyful smile looking slightly toward the groom.
Groom: Wearing a classic ivory silk panchakacham dhoti and matching silk shirt with golden tissue angavastram over one shoulder, neatly groomed beard, warm affectionate smile looking gently at the bride.
Environment &amp; Lighting: Softly blurred floral mandap pillars decorated with orange marigold garlands and brass oil lamps casting warm amber rim light. Shot on 85mm f/1.4 portrait lens, authentic skin pores and silk weave textures.
Identity Rule: Strictly preserve the exact facial bone structure, eye shape, nose contour, and natural skin tone of both uploaded reference photos without swapping faces.
Aspect Ratio: 9:16 vertical.
Negative Constraints: plastic skin, AI airbrushing, extra fingers, distorted jewelry patterns, blurred faces, cartoon rendering, watermarks.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">02.</span> Emotional Sindoor Ceremony Close-Up
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      Emotional ceremony stills work best when the camera stays tight around chest-up framing and hand geometry is explicitly anchored—for example, specifying the groom's thumb and fingertips lightly poised above the hairline parting. Check our <a href="/prompt/sindoor-love-couple" class="text-emerald-600 font-semibold hover:underline">Sindoor Love-Couple</a> template for reference.
    </p>

    ${showcaseCard(
      'v1796400852/1000301829_o9vure.jpg',
      'Sindoor Love-Couple (Intimate Ceremony Close-Up)',
      'sindoor-love-couple',
      'Emotional golden-lit ceremonial frame capturing genuine tenderness, crisp traditional jewelry highlights, and natural hand anatomy.'
    )}

    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 2: Sacred Sindoor Ritual Golden-Light Still</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">9:16 Vertical</span>
      </div>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Cinematic ultra-realistic wedding close-up still capturing the sacred sindoor moment.
Pose &amp; Anatomy: The groom leans gently forward on the left with a serene loving gaze, carefully applying crimson vermilion sindoor along the bride's central hair parting using his right thumb and forefinger, maintaining anatomically natural five-finger hand posture. The bride stands on the right with softly lowered eyelashes, a calm joyful glow, and delicate bridal makeup.
Wardrobe: Traditional silk saree in emerald and gold zari, maang tikka centered cleanly on forehead, layered gold necklaces. Groom in cream embroidered silk kurta.
Lighting: Soft golden sanctuary glow with glowing brass diyas in creamy bokeh behind them. High-resolution DSLR raw film look.
Identity Lock: Maintain faithful likeness for both the bride and groom from the two uploaded selfies. Keep eyes sharp and natural.
Negative Constraints: extra fingers, mutated wrist, smudged vermilion over eyes, distorted maang tikka, synthetic gloss.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">03.</span> Save-the-Date &amp; Double-Exposure Invitation Posters
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      Many couples want creative vertical posters for WhatsApp invitations or Instagram Reels. Blending dual silhouettes—like our <a href="/prompt/weddings-frames" class="text-emerald-600 font-semibold hover:underline">Weddings Frames Heart Silhouette</a> and <a href="/prompt/couples-wedding" class="text-emerald-600 font-semibold hover:underline">Couples Wedding Frame</a>—turns two ordinary portraits into magazine-ready keepsakes.
    </p>

    ${showcaseCard(
      'v1789216316/WhatsApp_Image_2026-09-12_at_5.25.37_PM_ahngov.jpg',
      'Weddings Frames (Heart & Double-Exposure Poster)',
      'weddings-frames',
      'Creative save-the-date invitation visual combining traditional bridal styling with artistic silhouette framing.'
    )}

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">04.</span> Best Practices for Bridal Jewelry &amp; Silk Accuracy
    </h2>
    <ul class="space-y-2.5 text-slate-700 mb-6 list-disc pl-5">
      <li><strong>Name Specific Ornaments:</strong> Generic terms like "Indian jewelry" confuse diffusion models. Specify <code>jhumka earrings</code>, <code>maang tikka</code>, <code>matha patti</code>, or <code>kasu mala</code> so the AI renders crisp goldwork.</li>
      <li><strong>Anchor Skin Texture:</strong> Avoid "airbrushed bridal glow." Ask for <em>"natural warm Indian skin texture, soft golden specular highlight, untouched pores"</em> to match real photography.</li>
      <li><strong>Explore Solo Bridal Looks Too:</strong> Building a bride-only set? Visit our <a href="/blog/south-indian-bridal-traditional-saree-ai-prompts" class="text-emerald-600 font-semibold hover:underline">South Indian Bridal Saree Guide</a> and <a href="/collections" class="text-emerald-600 font-semibold hover:underline">PromptsOne Curated Collections</a>.</li>
    </ul>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">05.</span> Frequently Asked Questions
    </h2>
    <div class="space-y-4 mb-8">
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">Can I upload separate bride and groom photos instead of one joint selfie?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Yes! In both ChatGPT GPT-4o and Google Gemini, attaching two clean front-facing solo portraits produces sharper facial identity than a distant cropped couple photo.</p>
      </div>
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">How do I leave space for "Save the Date" wedding text?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Add <code>negative clean blurred pastel sky or bokeh space in the upper 20% for wedding invitation typography, no embedded text</code> so the AI keeps text clean until you add fonts in Canva.</p>
      </div>
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">Which color sarees look best in AI wedding portraits?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Deep crimson, emerald green, royal blue, and classic Kerala ivory Kasavu contrast cleanly against warm marigold temple backgrounds without washing out skin tones.</p>
      </div>
    </div>
    `
  },
  {
    slug: 'indian-couple-watercolor-oil-painting-vector-ai-prompts',
    title: 'Indian Couple Watercolor, Oil Painting & Doodle AI Art Prompts',
    seoTitle: 'Couple Watercolor, Oil & Doodle AI Prompts | PromptsOne',
    seoDesc: 'Turn couple selfies into textured watercolor sketches, classic oil paintings, and cute pastel doodle illustrations using PromptsOne verified ChatGPT & Gemini prompts.',
    seoKeywords: 'indian couple watercolor ai prompt, couple oil painting chatgpt prompt, romantic doodle illustration ai prompt, gift portrait ai prompt, college couple watercolor gemini',
    author: 'PromptsOne Editorial',
    category: 'Tutorials',
    readingTime: '7 min read',
    status: 'published',
    featuredImage: CLD_COVER + 'v1793359310/1000293016_fyuias.png',
    summary: 'Create print-ready anniversary gifts, canvas wall art, and nostalgic campus sketches using tested Watercolor, Oil Painting, and Doodle prompt blueprints.',
    contentHTML: `
    <p class="lead text-base sm:text-lg text-slate-700 leading-relaxed font-normal mb-6">
      Photorealism is not always what makes a romantic keepsake special. Whether you are designing a framed anniversary canvas, personalized mug art, or an aesthetic Instagram story background, illustrated fine-art styles—such as textured watercolor, Renaissance oil brushwork, and playful pastel doodles—feel timeless and deeply personal.
    </p>

    <p class="text-slate-700 leading-relaxed mb-6">
      Without disciplined medium prompts, however, AI generators drift back toward shiny 3D cartoons or generic airbrushed filters. Below are four verified PromptsOne templates tested on real Indian couple photos so pigment washes, graphite outlines, and canvas impasto stay crisp while preserving both partners' true likeness.
    </p>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">01.</span> Hand-Painted Watercolor &amp; Pencil Sketch Portrait
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      The secret to realistic watercolor art is naming the physical paper surface (<code>300gsm cold-press watercolor paper</code>) and combining subtle ink/graphite sketching around facial eyes and hairlines, as seen in <a href="/prompt/romantic-indian-couple-watercolor-pencil-sketch" class="text-emerald-600 font-semibold hover:underline">Romantic Indian Couple – Watercolor Pencil Sketch</a>.
    </p>

    ${showcaseCard(
      'v1793359310/1000293016_fyuias.png',
      'Romantic Indian Couple – Watercolor Pencil Sketch',
      'romantic-indian-couple-watercolor-pencil-sketch',
      'Delicate hand-drawn graphite contours layered with luminous pigment blooms, preserving authentic jewelry and natural smiles.'
    )}

    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 1: Cold-Press Watercolor &amp; Graphite Sketch</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">4:5 Print Frame</span>
      </div>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Fine-art hand-painted watercolor and delicate graphite pencil sketch of an affectionate young Indian couple standing closely side by side against a minimal textured cream paper background.
Medium &amp; Surface: Visible 300gsm cold-press textured watercolor paper grain, clean delicate charcoal-pencil facial contours, expressive soft pigment washes in warm terracotta, indigo, and marigold tones with natural wet-on-wet watercolor blooms fading gently toward white page margins.
Wardrobe: Woman wears a pastel floral kurta or silk saree with delicate jhumka earrings and tiny bindi; man wears a crisp rolled-sleeve linen shirt and subtle wristwatch.
Identity Lock: Preserve exact recognizable facial geometry, eye expressions, hair volume, and smiles of both uploaded reference subjects inside the artistic medium.
Aspect Ratio: 4:5 portrait frame ready for printing.
Negative Constraints: 3D Pixar style, glossy CGI plastic skin, thick heavy vector outlines, photorealistic background clutter, watermarks.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">02.</span> Museum Oil Painting with Impasto Palette Knife Texture
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      For anniversary wall prints, oil painting delivers rich golden warmth. Inspired by <a href="/prompt/romantic-couple-oil-painting-cinematic-warm-portrait" class="text-emerald-600 font-semibold hover:underline">Romantic Couple Oil Painting</a> and <a href="/prompt/oil-painting-stills" class="text-emerald-600 font-semibold hover:underline">Oil Painting Stills</a>, use chiaroscuro shadow balance so candlelight glows softly across skin and fabric folds.
    </p>

    ${showcaseCard(
      'v1793514844/1000269411_byk15f.jpg',
      'Romantic Couple Oil Painting | Warm Portrait',
      'romantic-couple-oil-painting-cinematic-warm-portrait',
      'Museum-grade textured canvas brushstrokes with rich amber highlights and romantic classical warmth.'
    )}

    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 2: Classical Warm Canvas Oil Portrait</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">9:16 / 4:5</span>
      </div>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Museum-quality classic romantic oil painting on linen canvas of a young Indian couple in an intimate close portrait. Rich expressive directional brushwork, subtle impasto highlights along gold earrings, collarbone, and hair curls, deep espresso umber and warm burnt-sienna chiaroscuro background.
Mood: Tender quiet intimacy, heads leaning gently close, calm loving gaze.
Identity Fidelity: Faithfully translate both uploaded faces into the oil painting style without losing genuine eye, nose, or jawline likeness.
Negative Constraints: flat digital vector fill, airbrushed gradient, anime eyes, bright neon colors, photographic smoothness.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">03.</span> Playful Pastel Doodles &amp; Nostalgic College Vibes
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      Want lighthearted phone wallpapers or campus memories? Check out <a href="/prompt/romantic-doodles" class="text-emerald-600 font-semibold hover:underline">Romantic Doodles</a> for clean minimal vector charm, or revisit sweet student days with <a href="/prompt/college-vibes" class="text-emerald-600 font-semibold hover:underline">College Vibes</a> featuring red ethnic kurtas, checked shirts, and sunlit college corridors.
    </p>

    ${showcaseCard(
      'v1793852740/1000294680_ya08qa.jpg',
      'Romantic Doodles (Playful Minimal Couple Illustration)',
      'romantic-doodles',
      'Clean pastel storyboard illustration aesthetic ideal for lock-screen wallpapers, stickers, and personalized couple cards.'
    )}

    <p class="text-slate-700 leading-relaxed mb-6">
      Compare different medium behaviors side-by-side in our <a href="/blog/2d-anime-vs-watercolor-vs-charcoal-ai-art-styles" class="text-emerald-600 font-semibold hover:underline">Art Styles Comparison Guide</a> or browse dozens more painted couple pieces inside <a href="/couple-prompts" class="text-emerald-600 font-semibold hover:underline">PromptsOne Couple Prompts</a>.
    </p>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">04.</span> Frequently Asked Questions
    </h2>
    <div class="space-y-4 mb-8">
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">Which aspect ratio prints cleanly for framed couple gifts?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Always prompt for <code>4:5 portrait</code> (matches standard 8x10 and 16x20 photo frames) rather than 9:16 mobile vertical, which trims edges at standard print labs.</p>
      </div>
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">Why do AI watercolor drawings sometimes look too realistic?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Adding physical constraints like <code>300gsm cold-press paper texture, unpainted white margins, visible pencil underdrawing</code> forces the model out of photorealism into authentic painting.</p>
      </div>
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">Does Gemini or ChatGPT handle oil texture better?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">ChatGPT GPT-4o excels at warm classical impasto brushstrokes and faithful likeness, while Gemini shines when combining vibrant Indian attire colors with fine watercolor blooms.</p>
      </div>
    </div>
    `
  },
  {
    slug: 'dramatic-south-indian-movie-still-couple-ai-prompts',
    title: 'Cinematic South Indian Movie-Still Couple Prompts: Rain, Twilight & Emotions',
    seoTitle: 'South Indian Movie-Still Couple Prompts | PromptsOne',
    seoDesc: 'Generate Tollywood & Kollywood cinema stills of couples in gentle rain, twilight balconies, and emotional scenes with crisp 85mm shallow depth of field.',
    seoKeywords: 'south indian movie still ai prompt, romantic rain couple prompt chatgpt, emotional couple portrait prompt gemini, twilight romance couple prompt, telugu cinema couple still ai',
    author: 'PromptsOne Editorial',
    category: 'Tutorials',
    readingTime: '8 min read',
    status: 'published',
    featuredImage: CLD_COVER + 'v1796055519/1000301352_s7jlrw.jpg',
    summary: 'Master cinema-grade Telugu and Tamil movie-still aesthetics—controlling restrained facial emotion, rain-slicked amber street bokeh, and twilight rim lighting.',
    contentHTML: `
    <p class="lead text-base sm:text-lg text-slate-700 leading-relaxed font-normal mb-6">
      Modern South Indian romantic cinema—from golden-lit balcony conversations to quiet monsoon umbrella walks—has a signature visual language: rich emerald and magenta silk tones, warm amber practical lamps in the background, razor-shallow 85mm f/1.4 bokeh, and deeply restrained emotion in the eyes rather than melodramatic poses.
    </p>

    <p class="text-slate-700 leading-relaxed mb-6">
      Replicating true movie-still storytelling with AI requires precise control over foreground/background focus planes and micro-expressions. Study these three blockbuster couple blueprints directly from <a href="/couple-prompts" class="text-emerald-600 font-semibold hover:underline">PromptsOne's Couple Gallery</a>.
    </p>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">01.</span> Emotional Shallow-Depth Two-Shot ("Silent Tears")
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      One mistake creators make when writing sad or intense prompts is asking for "crying heavily," which causes distorted open mouths and fake cartoon teardrops. Look closely at how <a href="/prompt/silent-tears-couple" class="text-emerald-600 font-semibold hover:underline">Silent Tears-Couple</a> separates focus planes and controls tears cleanly.
    </p>

    ${showcaseCard(
      'v1796055519/1000301352_s7jlrw.jpg',
      'Silent Tears-Couple (Dramatic 85mm Two-Shot)',
      'silent-tears-couple',
      'Foreground focus on delicate sorrowful expression paired with soft-focus background intensity, backlit hair, and warm marigold home ambiance.'
    )}

    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 1: Restrained Emotional South Indian Film Two-Shot</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">9:16 Vertical</span>
      </div>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Ultra-realistic 8K dramatic South Indian movie-still photograph, vertical 9:16 shallow depth-of-field two-shot.
Foreground Right (sharp crisp focus, chest-up): A young Indian woman angled three-quarters right with head gently bowed, eyes softly closed in quiet unspoken sorrow (no exaggerated sobbing, lips gently closed, subtle glistening tear trail strictly along cheek only). Forest-green zari blouse, rich magenta silk saree, tiny bindi, gold pearl jhumkas, loose backlit wavy hair.
Background Left (softly out-of-focus): A young Indian man in a crisp white textured linen shirt with rolled sleeves looking intently toward her with silent concern and emotional depth.
Atmosphere &amp; Lens: Warm traditional Indian courtyard/doorway softly blurred with pendant lights and hanging orange marigold garlands, golden backlighting rim-lighting both silhouettes, 85mm f/1.4 cinema lens, authentic skin pores.
Identity Rule: Preserve both subjects' exact real faces and natural skin tones from uploaded photos.
Negative Constraints: exaggerated open mouth crying, hanging fake tears below chin, plastic skin, flat studio flash, text.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">02.</span> Monsoon Umbrella Street Romance
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      Rain reflections double visual richness—wet asphalt mirrors golden streetlights while fine droplets catch rim light along a black umbrella edge. Our <a href="/prompt/rainy-romance-2" class="text-emerald-600 font-semibold hover:underline">Rainy Romance Umbrella Portrait</a> and <a href="/prompt/rainy-romance-couple" class="text-emerald-600 font-semibold hover:underline">Rainy Romance-Couple Night Walk</a> enforce single-umbrella geometry so the AI never generates weird floating handles.
    </p>

    ${showcaseCard(
      'v1793852403/1000294677_dduhou.jpg',
      'Rainy Romance-Couple (Monsoon Evening Couple Walk)',
      'rainy-romance-couple',
      'Atmospheric evening rain cinematography featuring cream floral saree embroidery, wet street reflections, and warm amber bokeh.'
    )}

    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 2: Night Rain Streetlight Umbrella Scene</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">4:5 Cinema</span>
      </div>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Cinematic ultra-realistic movie still of a young South Indian couple walking close together under one single large black umbrella during gentle evening rain.
Man: Thick dark wavy hair, wearing a dark tailored jacket over matte black shirt, holding the umbrella naturally overhead while smiling warmly toward her.
Woman: Wearing a cream-beige floral embroidered saree, antique gold jhumkas, jasmine gajra in dark wavy hair, arm gently linked through his while looking up affectionately.
Environment: Rain-slicked city street reflecting golden streetlights and warm amber shop bokeh, visible fine diagonal rain droplets catching backlight, subtle wet silk sheen, 85mm cinema grain.
Identity Lock: Maintain faithful likeness of both partners from uploaded reference photos. Keep rain drops off both eyes and faces for sharp clarity.
Negative Constraints: floating umbrella, multiple umbrellas, blurred distorted faces, extra arms, neon cyberpunk glow, watermarks.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">03.</span> Blue-Hour Twilight &amp; Rose Petal Poetics
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      Balancing cool indigo dusk sky against warm tungsten balcony glow creates instant theater magic. Explore <a href="/prompt/twilight-romance-couple" class="text-emerald-600 font-semibold hover:underline">Twilight Romance-Couple</a> and <a href="/prompt/rose-romance-couple" class="text-emerald-600 font-semibold hover:underline">Rose Romance-Couple</a> for dusk and floral storytelling, or sharpen your optics vocabulary in our <a href="/blog/cinematic-lighting-camera-lens-keywords-ai-photography" class="text-emerald-600 font-semibold hover:underline">Cinematic Lighting &amp; Lens Keywords Guide</a>.
    </p>

    ${showcaseCard(
      'v1796054539/1000301344_uzk7dw.jpg',
      'Twilight Romance-Couple (Blue Hour & Warm Lantern Bokeh)',
      'twilight-romance-couple',
      'Teal-and-amber dusk color harmony framing natural romantic closeness without heavy synthetic filters.'
    )}

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">04.</span> Frequently Asked Questions
    </h2>
    <div class="space-y-4 mb-8">
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">How do I keep heavy rain from obscuring couple faces?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Explicitly write <code>gentle light drizzle catching backlight around them, zero heavy water streaks covering eyes or faces</code> so the umbrella protects both faces cleanly.</p>
      </div>
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">Why did my shallow-depth two-shot blur both people instead of just the background?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Designate one anchor plane: label one subject <code>Foreground Right (razor sharp focus)</code> and the second subject either on the exact same focal plane OR <code>softly out-of-focus background</code> intentionally.</p>
      </div>
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">Where can I copy negative exclusions for hands and blurred faces?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Use our dedicated <a href="/blog/negative-prompts-cheatsheet-fix-ai-hands-eyes-faces" class="text-emerald-600 font-semibold hover:underline">Ultimate Negative Prompts Cheatsheet</a> for ready-to-paste anatomy filters.</p>
      </div>
    </div>
    `
  },
  {
    slug: 'romantic-anime-couple-ai-prompts-train-sakura-moonlight',
    title: 'Best 2D Romantic Anime Couple Prompts: Proposals, Trains & Sakura Sunsets',
    seoTitle: '2D Romantic Anime Couple AI Prompts | PromptsOne',
    seoDesc: 'Generate studio-grade 2D Japanese romantic anime couple art featuring train journeys, sakura sunsets, alpine proposals, and moonlit Indian traditions.',
    seoKeywords: 'romantic anime couple ai prompt, 2d japanese anime couple chatgpt prompt, train journey anime ai art, sakura sunset couple anime prompt, indian anime wedding prompt gemini',
    author: 'PromptsOne Editorial',
    category: 'Tutorials',
    readingTime: '7 min read',
    status: 'published',
    featuredImage: CLD_COVER + 'v1794580458/1000296950_dyx3wv.jpg',
    summary: 'Turn real couple photos into lyrical 2D Japanese anime film frames—covering scenic train rides, cherry blossom sunsets, proposal moments, and cultural wedding stills.',
    contentHTML: `
    <p class="lead text-base sm:text-lg text-slate-700 leading-relaxed font-normal mb-6">
      Few creative trends go viral faster on Instagram Reels and Pinterest than turning real couple snapshots into luminous, Makoto-Shinkai-inspired 2D Japanese anime movie stills. Floating cherry blossom petals, golden sunlight streaming across wooden train compartments, and expressive hand-drawn cel-shaded eyes evoke effortless nostalgia.
    </p>

    <p class="text-slate-700 leading-relaxed mb-6">
      The catch? Without strict medium separation, AI engines frequently generate glossy 3D game avatars instead of authentic flat cel-shaded line art. Explore all 50+ anime recipes in the <a href="/anime" class="text-emerald-600 font-semibold hover:underline">PromptsOne Anime Library</a>, or start with our highest-performing couple anime blueprints below.
    </p>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">01.</span> Alpine Lakeside Engagement Proposal ("Forever Promise")
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      From sparkling violet iris highlights to delicate lavender petals drifting through alpine breeze, <a href="/prompt/forever-promise-anime" class="text-emerald-600 font-semibold hover:underline">Forever Promise-Anime</a> nails joyful surprise while maintaining clean anatomy on kneeling knees and ring-box hands.
    </p>

    ${showcaseCard(
      'v1794580458/1000296950_dyx3wv.jpg',
      'Forever Promise-Anime (Scenic Ring Proposal)',
      'forever-promise-anime',
      'Pure 2D romantic anime film framing capturing one-knee engagement emotion beside crystal alpine mountains.'
    )}

    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 1: 2D Japanese Anime Lakeside Proposal</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">9:16 Vertical</span>
      </div>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Pure 2D Japanese romantic anime movie illustration of a young couple sharing an emotional engagement proposal beside a shimmering mountain lake at golden sunset.
Characters: On the right, a young woman with long flowing dark chestnut-brown wavy hair adorned with pink cherry blossoms, wearing an off-shoulder pastel lavender gown, gently covering her happy surprised smile with naturally shaped hands. On the left, a young man with thick dark hair in an ivory formal suit kneels on one knee, holding an open velvet ring box toward her with a warm loving gaze.
Art Style: Authentic hand-drawn crisp anime linework, expressive jewel-like anime eyes, soft cel shading, drifting cherry blossom petals, painted gouache sky clouds with luminous golden rim light. Preserve both individuals' key hair and facial likeness inside 2D anime stylization.
Aspect Ratio: 9:16 vertical (1080x1920).
Negative Constraints: 3D CGI render, Blender doll plastic shading, photorealistic textures, extra fingers on ring box, distorted knees, chibi proportions.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">02.</span> Nostalgic Train-Window Journeys &amp; Sakura Sunsets
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      Classic anime romance thrives on quiet travel transitions. Pair warm afternoon window shafts from <a href="/prompt/trainjourney-anime" class="text-emerald-600 font-semibold hover:underline">TrainJourney-Anime</a> with blushing dusk horizons like <a href="/prompt/sakura-sunset-anime" class="text-emerald-600 font-semibold hover:underline">Sakura Sunset-Anime</a> and <a href="/prompt/moonlit-romance-anime" class="text-emerald-600 font-semibold hover:underline">Moonlit Romance-Anime</a>.
    </p>

    ${showcaseCard(
      'v1795233856/1000298640_qtt3hl.jpg',
      'TrainJourney-Anime (Golden Window Sunlight)',
      'trainjourney-anime',
      'Dreamy vintage train interior filled with dust-lit sunbeams, gentle shoulder-lean comfort, and rushing countryside greenery.'
    )}

    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 2: Golden Sunbeam Train Journey Couple Scene</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">9:16 Vertical</span>
      </div>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Lyrical 2D Japanese romantic anime film still inside an atmospheric coastal train car during late afternoon golden hour.
Scene &amp; Pose: The couple sits closely together beside an open rectangular train window overlooking coastal ocean cliffs and sunlit clouds. Warm diagonal light beams cut across plush retro seats, catching loose breeze-blown hair strands and soft smiles. Both look peacefully toward the window or each other with calm affection.
Art Direction: Studio-grade hand-drawn 2D anime movie aesthetic, crisp thin ink outlines, flat cel shading with glowing amber window bounce light, detailed mechanical window latches and subtle painted motion blur outside.
Identity Rule: Adapt both uploaded selfie identities faithfully into harmonious adult 2D anime faces.
Negative Constraints: 3D CGI animation, rubbery skin highlights, empty blank eyeballs, deformed seat geometry, watermarks.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">03.</span> Indian Cultural Romance in 2D Anime ("Mangalsutra Moment")
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      Blending authentic Indian traditions with Japanese cel shading creates unforgettable cultural crossovers! From blue sarees in <a href="/prompt/blue-elegance-anime" class="text-emerald-600 font-semibold hover:underline">Blue Elegance-Anime</a> to bridal intimacy in <a href="/prompt/mangalsutra-moment-anime" class="text-emerald-600 font-semibold hover:underline">Mangalsutra Moment-Anime</a>, detail every traditional ornament explicitly so anime style never erases bindis or gold chains.
    </p>

    ${showcaseCard(
      'v1795361503/1000299191_d12cjq.jpg',
      'Mangalsutra Moment-Anime (Cultural Wedding Art)',
      'mangalsutra-moment-anime',
      'Pure 2D cel-shaded artwork capturing intricate Indian bridal silk, sacred mangalsutra beads, and shy joyful camera glance.'
    )}

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">04.</span> Frequently Asked Questions
    </h2>
    <div class="space-y-4 mb-8">
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">Why does ChatGPT sometimes draw anime couples as glossy 3D dolls?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Keywords like "8K ultra realistic" inside an anime prompt conflict with flat illustration. Always replace them with <code>PURE 2D hand-drawn Japanese anime film illustration, crisp thin ink lines, flat cel shading</code> and add <code>3D CGI, Pixar, Blender</code> in Negative Constraints.</p>
      </div>
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">Can anime prompts preserve beards, glasses, or bindis?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Yes—explicitly call out <code>neat dark anime beard stubble</code>, <code>thin metal round glasses</code>, or <code>tiny crimson round bindi on forehead</code> so they aren't stylized away.</p>
      </div>
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">Where can I explore more Indian anime prompts?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Visit our dedicated <a href="/anime" class="text-emerald-600 font-semibold hover:underline">Anime Prompts Category</a> with over 50 tested monsoon, sunset, and bridal illustrations.</p>
      </div>
    </div>
    `
  },
  {
    slug: 'two-face-reference-couple-ai-prompt-engineering-guide',
    title: 'Two-Person Couple AI Guide: Double Exposure, Framing & Face Lock',
    seoTitle: 'Two-Face Couple AI Prompt Engineering Guide | PromptsOne',
    seoDesc: 'Stop AI face blending! Learn spatial left-right locking, clean hand-boundary prompts, double-exposure blending, and macro framing for real two-person couple portraits.',
    seoKeywords: 'two face reference ai prompt, keep two faces accurate chatgpt gemini, double exposure couple ai prompt, fix face swap in couple ai photo, couple prompt engineering guide',
    author: 'PromptsOne Editorial',
    category: 'Guides',
    readingTime: '8 min read',
    status: 'published',
    featuredImage: CLD_COVER + 'v1795775186/1000300454_zrkamg.jpg',
    summary: 'Master the hardest AI image skill: generating accurate two-person couple portraits without partner face-swaps, distorted touching hands, or double-exposure collage seams.',
    contentHTML: `
    <p class="lead text-base sm:text-lg text-slate-700 leading-relaxed font-normal mb-6">
      Generating a clean solo portrait from one selfie is relatively straightforward. The moment you upload <strong>two reference photos</strong>—one male, one female—and ask ChatGPT or Google Gemini to place them together, diffusion models often average their features together, accidentally swap eye shapes, or tangle fingers awkwardly across collars.
    </p>

    <p class="text-slate-700 leading-relaxed mb-6">
      The top prompts on PromptsOne—including <a href="/prompt/golden-whispers-couple" class="text-emerald-600 font-semibold hover:underline">Golden Whispers-Couple</a>, <a href="/prompt/forever-yours-couple" class="text-emerald-600 font-semibold hover:underline">Forever Yours-Couple</a>, and <a href="/prompt/together-sketch-couple" class="text-emerald-600 font-semibold hover:underline">Together Sketch-Couple</a>—solve these multi-subject glitches systematically using spatial coordinates and boundary rules.
    </p>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">01.</span> Rule #1: Assign Spatial Zones to Prevent Face Blending
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      Never refer to your uploads generically as "the two people." Label each photo's exact anchor zone in the frame (e.g., <code>Man positioned Left foreground</code> and <code>Woman positioned Right slightly ahead</code>) alongside non-overlapping facial traits (hair texture, facial hair, bindi).
    </p>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">02.</span> Rule #2: Clean Hand Boundaries &amp; Subtle Smile Control
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      Touching hands over dark shirts are the #1 cause of AI anatomy failures. Notice how <a href="/prompt/golden-whispers-couple" class="text-emerald-600 font-semibold hover:underline">Golden Whispers-Couple</a> cleanly solves both problems: it explicitly states <code>keep hands completely outside the visible upper frame</code> and prevents uncanny AI grins using <code>subtle closed-mouth smile, zero visible teeth</code>.
    </p>

    ${showcaseCard(
      'v1795775186/1000300454_zrkamg.jpg',
      'Golden Whispers-Couple (Double Exposure Blueprint)',
      'golden-whispers-couple',
      'Dual-scene vertical blend pairing an intimate gaze above with a tranquil lakeside silhouette sunset inside the lower coat silhouette.'
    )}

    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 1: Seamless Cinematic Double-Exposure Couple Portrait</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">9:16 Vertical</span>
      </div>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Breathtaking ultra-realistic cinematic double-exposure vertical portrait blending two seamless scenes using the uploaded male and female reference photos.
UPPER SECTION (Close-Up Gaze): Woman on right in pink embroidered ethnic outfit with a tiny flower tucked in long black hair; Man on left in black shirt with wavy dark hair. Both share gentle intimate eye contact with calm closed-mouth romantic smiles (no teeth grin). Keep hands cleanly outside the visible upper frame.
LOWER SECTION (Silhouette Blend): Merged organically inside the lower torso silhouettes without panel borders, show the same couple seen from behind sitting side-by-side beside a calm lakeside watching a golden-orange horizon sunset with pink foreground blossoms.
Blending Rule: True translucent double-exposure light fade—never split-screen boxes or collage frames. Preserve exact distinct facial identities of both uploaded subjects.
Aspect Ratio: 9:16 Instagram Reel composition.
Negative Constraints: split panel collage, harsh dividing lines, swapped faces, hands clutching collar, teeth smile distortion, blurry eyes.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">03.</span> Rule #3: Edge-to-Edge Macro Framing &amp; Monochrome Intimacy
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      Ultra-tight cinema macro crops—like <a href="/prompt/together-sketch-couple" class="text-emerald-600 font-semibold hover:underline">Together Sketch-Couple</a>—eliminate background chaos completely by specifying exact frame borders (<code>left border slices man's outer cheek, bottom border ends cleanly below chin</code>). When faces fill 90% of the canvas, GPT-4o and Gemini achieve staggering pore-level photorealism!
    </p>

    ${showcaseCard(
      'v1796827578/1000302440_d1dehv.jpg',
      'Together Sketch-Couple (Macro Monochrome Film Crop)',
      'together-sketch-couple',
      'Edge-to-edge black-and-white fine-grain cinema still focusing purely on peacefully closed eyes, shared expressions, and forehead bindi detail.'
    )}

    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 2: Macro Edge-to-Edge Monochrome Cinema Frame</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">9:16 Macro</span>
      </div>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Ultra-tight vertical 9:16 macro close-up black-and-white cinema film still filling the entire frame strictly with the couple's eyes, noses, and lips (no ears, no neck, zero background wall).
Spatial Crop: Left edge slices through the man's outer cheek; right edge borders the woman's outer eye; top filled with tousled dark hair; bottom ends smoothly at chin silhouette.
Expression: On the left facing right, the man has peacefully closed eyes and subtle closed-mouth warmth; on the right nestled gently close, the woman tilts slightly upward with dreamy closed eyes and tiny round black bindi on forehead. Soft matte monochrome 35mm film grain.
Identity Lock: Maintain authentic nose bridge shapes, brow contours, and likeness from both reference images.
Negative Constraints: extra space, background room, harsh digital contrast, watermarks, cropped half eyeballs.</code></div>
    </div>

    <p class="text-slate-700 leading-relaxed mb-6">
      Want even deeper control over solo vs. duo reference uploads? Combine these spatial techniques with our <a href="/blog/keep-exact-same-face-chatgpt-gemini-ai-images" class="text-emerald-600 font-semibold hover:underline">Same-Face Reference Guide</a> and explore interactive framing styles inside <a href="/couple-prompts" class="text-emerald-600 font-semibold hover:underline">Couple Prompts</a> or <a href="/collections" class="text-emerald-600 font-semibold hover:underline">Featured Collections</a>.
    </p>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">04.</span> Frequently Asked Questions
    </h2>
    <div class="space-y-4 mb-8">
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">Why do double-exposure AI prompts sometimes turn into two stacked boxes?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Unless you explicitly add <code>translucent silhouette merge, never separate panels, collage borders, or hard horizontal lines</code>, AI models treat upper/lower instructions as split grids.</p>
      </div>
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">How do I upload two photos cleanly so ChatGPT knows who is who?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Attach Photo 1 (Man) and Photo 2 (Woman) as clear solo headshots in bright even daylight, then mention <em>"First photo is the man on the left; second photo is the woman on the right"</em> right before your scene prompt.</p>
      </div>
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">Which eye expressions hold likeness better in close-ups?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Direct camera eye contact preserves iris recognition strongly, whereas softly closed peaceful eyes or sideways affectionate glances avoid uncanny-valley gaze alignment errors.</p>
      </div>
    </div>
    `
  }
];

async function verifyAllUrls(urls) {
  console.log(`Verifying ${urls.length} Cloudinary URLs...`);
  let failed = 0;
  await Promise.all(urls.map(async (u) => {
    try {
      const r = await fetch(u, { method: 'HEAD' });
      const ct = r.headers.get('content-type') || '';
      if (r.status !== 200 || !ct.startsWith('image/')) {
        console.error(`BROKEN IMG [${r.status} ${ct}]: ${u}`);
        failed++;
      }
    } catch (e) {
      console.error(`ERROR IMG: ${u} -> ${e.message}`);
      failed++;
    }
  }));
  if (failed > 0) throw new Error(`Aborting: ${failed} image URLs failed pre-flight verification.`);
  console.log('✅ All Cloudinary image URLs verified 200 OK!');
}

async function run() {
  // 1. Collect and verify every single Cloudinary image URL used
  const urlsToVerify = new Set(Object.values(existingCoverMap));
  for (const b of newCoupleBlogs) {
    urlsToVerify.add(b.featuredImage);
    const matches = [...b.contentHTML.matchAll(/src="(https:\/\/[^"]+)"/g)].map(m => m[1]);
    matches.forEach(u => urlsToVerify.add(u));
  }
  await verifyAllUrls([...urlsToVerify]);

  // 2. Fetch existing blogs to map exact Firestore doc IDs
  const listRes = await fetch(`${BASE_API}?pageSize=100`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const listJson = await listRes.json();
  if (!listRes.ok) throw new Error(`Failed to fetch blogs: ${JSON.stringify(listJson)}`);
  const existingDocs = listJson.documents || [];

  // 3. Patch existing blogs with clean Cloudinary gallery covers (and clean expiring inline OpenAI img if present)
  let updatedCount = 0;
  for (const doc of existingDocs) {
    const docId = doc.name.split('/').pop();
    const slug = doc.fields?.slug?.stringValue || docId;
    const targetCover = existingCoverMap[slug];
    if (!targetCover) continue;

    const existingHtml = doc.fields?.contentHTML?.stringValue || '';
    const hasOpenAiInline = existingHtml.includes('images.openai.com');

    const updateFields = {
      featuredImage: { stringValue: targetCover }
    };
    const maskParams = ['updateMask.fieldPaths=featuredImage'];

    if (hasOpenAiInline) {
      const cleanedHtml = existingHtml.replace(
        /https:\/\/images\.openai\.com\/[^"'\s)]+/g,
        targetCover
      );
      updateFields.contentHTML = { stringValue: cleanedHtml };
      maskParams.push('updateMask.fieldPaths=contentHTML');
    }

    const patchUrl = `${BASE_API}/${encodeURIComponent(docId)}?${maskParams.join('&')}`;
    const pr = await fetch(patchUrl, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ fields: updateFields })
    });
    if (!pr.ok) {
      throw new Error(`Patch failed for ${slug}: ${pr.status} ${await pr.text()}`);
    }
    updatedCount++;
    console.log(`🖼️  Updated cover image: ${slug}`);
  }
  console.log(`✅ Updated ${updatedCount} existing blogs with reliable PromptsOne Cloudinary gallery images!`);

  // 4. Insert the 5 brand-new Couple SEO blogs
  const baseTime = Date.now();
  for (let i = 0; i < newCoupleBlogs.length; i++) {
    const b = newCoupleBlogs[i];
    const tsIso = new Date(baseTime - i * 60000).toISOString();
    const fields = {
      title: { stringValue: b.title },
      slug: { stringValue: b.slug },
      summary: { stringValue: b.summary },
      author: { stringValue: b.author },
      category: { stringValue: b.category },
      readingTime: { stringValue: b.readingTime },
      status: { stringValue: b.status },
      featuredImage: { stringValue: b.featuredImage },
      contentHTML: { stringValue: b.contentHTML },
      seoTitle: { stringValue: b.seoTitle },
      seoDesc: { stringValue: b.seoDesc },
      seoKeywords: { stringValue: b.seoKeywords },
      timestamp: { timestampValue: tsIso },
      publishDate: { timestampValue: tsIso }
    };

    const upsertUrl = `${BASE_API}/${encodeURIComponent(b.slug)}`;
    const res = await fetch(upsertUrl, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ fields })
    });
    if (!res.ok) {
      throw new Error(`Insert failed for ${b.slug}: ${res.status} ${await res.text()}`);
    }
    console.log(`📝 [${i + 1}/5] Saved Couple blog: ${b.title}`);
  }

  console.log('🎉 All blog cover images fixed & 5 Couple SEO blogs published to Firestore!');
}

run().catch(err => {
  console.error('❌ Error:', err);
  process.exit(1);
});
