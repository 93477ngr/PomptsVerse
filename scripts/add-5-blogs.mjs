import { readFileSync } from 'fs';
import { join } from 'path';

const configPath = join(process.env.USERPROFILE, '.config', 'configstore', 'firebase-tools.json');
const firebaseToolsConfig = JSON.parse(readFileSync(configPath, 'utf8'));
const token = firebaseToolsConfig.tokens.access_token;

const blogs = [
  {
    slug: 'trending-couple-ai-image-prompts-chatgpt-gemini',
    title: 'Trending Couple AI Image Prompts for ChatGPT & Gemini (2026)',
    seoTitle: 'Trending Couple AI Image Prompts for ChatGPT & Gemini (2026) | PromptsOne',
    seoDesc: 'Discover the best trending couple AI image prompts for ChatGPT and Google Gemini. Copy tested prompts for romantic anime, street style, charcoal sketches, and exact face preservation.',
    seoKeywords: 'couple ai image prompts, chatgpt couple prompts, gemini couple photo prompts, romantic ai image generator, ai couple portrait prompts 2026, promptsone couple prompts',
    author: 'PromptsOne Editorial',
    category: 'Tutorials',
    readingTime: '6 min read',
    status: 'published',
    featuredImage: 'https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=1200&q=80',
    summary: 'Master couple AI photography with our 2026 guide. Get tested, ready-to-copy prompts for casual street photography, 2D romantic anime, intimate charcoal sketches, and foolproof facial identity preservation.',
    contentHTML: `
    <p class="lead text-base sm:text-lg text-slate-700 leading-relaxed font-normal mb-6">
      Couple portraits and romantic visual aesthetics are dominating Instagram Reels, TikTok, and Pinterest in 2026. From candid 35mm film captures in sun-drenched European streets to whimsical 2D Japanese anime frames in monsoon rain, creators and couples are embracing generative AI to visualize cinematic love stories.
    </p>

    <p class="text-slate-700 leading-relaxed mb-6">
      However, anyone who has prompted two people in ChatGPT (DALL-E 3) or Google Gemini knows the persistent pitfalls: the model often morphs both individuals into identical-looking siblings, entangles extra hands, or applies unnatural plastic smoothing. To achieve believable chemistry, realistic clothing textures, and exact facial likeness, you need structured prompt engineering. Explore our complete gallery of <a href="/couple-prompts" class="text-emerald-600 font-semibold hover:underline">Couple Prompts on PromptsOne</a> or copy our battle-tested prompts below.
    </p>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">01.</span> Casual Street Style Couple (Warm Golden Hour)
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      The "casual street style" aesthetic replicates spontaneous documentary film photography. Inspired by our trending community favorite <a href="https://promptsone.com/" class="text-emerald-600 font-semibold hover:underline">"Golden Hour Street Style Couple Photography ❤️"</a>, this prompt focuses on coordinated minimalist streetwear, realistic garment wrinkles, and warm backlighting.
    </p>

    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 1: Urban Golden-Hour Streetwear Couple</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">9:16 Vertical</span>
      </div>
      <p class="text-xs text-slate-500 mb-2 font-medium">Click and copy directly into ChatGPT or Google Gemini with your uploaded reference photos.</p>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Full-body cinematic street photography of a stylish young couple walking hand-in-hand down a sun-drenched cobblestone avenue in late afternoon golden hour. 
Subject A (Man, left): Wearing an oversized cream heavyweight cotton hoodie, relaxed-fit charcoal linen trousers, and clean retro white sneakers.
Subject B (Woman, right): Wearing a matching cream cropped hoodie, beige pleated wide-leg pants, and vintage white sneakers, laughing naturally with her head turned affectionately toward him.
Camera & Environment: Shot on 35mm film prime lens, f/2.0 aperture, soft directional sunlight casting long golden shadows and a warm rim light glowing along their hair silhouettes. Natural skin pores, authentic clothing folds, out-of-focus cafe background with soft bokeh.
Identity Preservation Rule: Strictly preserve the exact facial features, bone structure, eye shape, smile, and skin undertones from the uploaded reference photos for both individuals. Do not blend or swap facial features.
Aspect Ratio: 9:16 vertical mobile wallpaper (1080x1920).
Negative Constraints: deformed hands, extra fingers, cartoonish skin, plastic sheen, overexposed highlights, distorted eyes, merged faces, blurry limbs.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">02.</span> Fine-Art Charcoal & Graphite Intimacy
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      When you want deep emotion rather than bright colors, a monochromatic graphite portrait creates timeless visual resonance. This style is inspired by PromptsOne's revered art piece <a href="https://promptsone.com/" class="text-emerald-600 font-semibold hover:underline">"Eternal Embrace-Couple"</a>, highlighting tender touch and dramatic chiaroscuro shading.
    </p>

    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 2: Emotional Forehead Kiss Charcoal Sketch</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">9:16 Vertical</span>
      </div>
      <p class="text-xs text-slate-500 mb-2 font-medium">Generates authentic paper grain, vine charcoal smudging, and pure black-and-white tones.</p>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Emotional fine-art digital charcoal and graphite pencil sketch of an intimate couple portrait. The man gently presses a loving kiss to the woman's forehead, eyes softly closed in quiet peace. Her hands rest tenderly on his chest.
Medium Physics: Drawn on heavy cold-press vellum paper with noticeable rough tooth texture. Soft vine charcoal smudges create gentle facial gradients, combined with dark 6B graphite cross-hatching for deep shadow contrast. Completely monochrome, pure black, grey, and paper-white.
Identity Preservation Rule: Keep the exact facial features, jawline contour, and facial identity of both individuals from the uploaded reference photos, rendered naturally within the charcoal medium without facial distortion.
Aspect Ratio: 9:16 vertical portrait.
Negative Constraints: color, sepia tint, digital smooth airbrushing, 3D CGI render, glossy skin, sharp vector lines, extra limbs, bad anatomy.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">03.</span> 2D Japanese Anime Monsoon Romance
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      If you love the cinematic atmosphere of Makoto Shinkai or Studio Ghibli films, combining rain reflections with glowing evening lanterns produces instant magic. Check out our dedicated <a href="/anime" class="text-emerald-600 font-semibold hover:underline">Anime Prompts Category</a> and reference artwork <a href="https://promptsone.com/" class="text-emerald-600 font-semibold hover:underline">"Rainy Romance-Anime"</a> for visual inspiration.
    </p>

    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 3: Glowing Monsoon Umbrella Romance</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">9:16 Vertical</span>
      </div>
      <p class="text-xs text-slate-500 mb-2 font-medium">Brings traditional attire and hand-drawn cel-shading together in an atmospheric rain setting.</p>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>A poetic 2D Japanese romantic anime illustration of a couple sharing a clear transparent umbrella in a cozy lantern-lit evening street during a gentle monsoon rain. 
The woman wears a flowing sunny-yellow traditional saree with delicate gold zari borders; the man wears a classic dark-navy linen kurta. Gentle water droplets glisten on the umbrella dome, with golden light reflecting off puddle ripples on the pavement.
Art Style: Hand-drawn cel animation style inspired by Makoto Shinkai, painted gouache background, crisp outline linework, warm ambient lighting, cinematic atmospheric depth.
Identity Rule: Translate the facial features and hair silhouette of the subjects from the reference images into authentic 2D anime style while maintaining clear individual recognition.
Aspect Ratio: 9:16 vertical composition.
Negative Constraints: 3D CGI render, photorealism, plastic texture, western cartoon, flat colors, blurry outlines, missing fingers.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">04.</span> 3 Rules for Preventing AI Face Merging in Couple Photos
    </h2>
    <ul class="space-y-3 text-slate-700 mb-6 list-disc pl-5">
      <li><strong>Explicit Role Separation:</strong> Always describe "Subject A (Man)" and "Subject B (Woman)" with completely different clothing colors and poses so the model does not cross-contaminate their attributes.</li>
      <li><strong>Physical Anchors:</strong> Give each person an independent task (e.g., holding a coffee cup, adjusting a watch, tucking a strand of hair) to avoid merged arms and conjoined fingers.</li>
      <li><strong>Dedicated Identity Preservation Clause:</strong> Always paste our standard PromptsOne identity clause right before your negative prompt block.</li>
    </ul>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">05.</span> Frequently Asked Questions (FAQ)
    </h2>
    <div class="space-y-4 mb-8">
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">How can I ensure both of our faces look accurate?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Upload a clear, front-facing joint photo or two separate headshots in Google Gemini or ChatGPT Plus, and include the Identity Preservation Rule specified in each prompt above.</p>
      </div>
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">Which aspect ratio is best for Instagram Reels wallpapers?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Always specify 9:16 (1080x1920 pixels) so the generated artwork fills your entire mobile phone display without awkward black bars or sideways cropping.</p>
      </div>
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">Where can I find more prompts like these?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Browse thousands of free, community-tested prompt templates in our <a href="/collections" class="text-emerald-600 font-semibold hover:underline">PromptsOne Curated Collections</a>.</p>
      </div>
    </div>
    `
  },
  {
    slug: 'south-indian-bridal-traditional-saree-ai-prompts',
    title: 'Best South Indian Bridal & Traditional Saree AI Prompts',
    seoTitle: 'Best South Indian Bridal & Traditional Saree AI Prompts | PromptsOne',
    seoDesc: 'Create authentic South Indian bridal portraits with ChatGPT and Gemini. Copy tested prompts for pure Kanjivaram silk sarees, temple jewelry, and golden-hour rim lighting.',
    seoKeywords: 'south indian bridal ai prompts, traditional saree ai prompts, chatgpt bridal photography prompts, kanjivaram silk saree ai image, indian bridal photoshoot prompts gemini, promptsone girls prompts',
    author: 'PromptsOne Editorial',
    category: 'Guides',
    readingTime: '5 min read',
    status: 'published',
    featuredImage: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=1200&q=80',
    summary: 'Bring the majesty of South Indian heritage weddings to life with precision AI prompts. Copy realistic templates for Kanjivaram silk weaves, 22k temple jewelry, and multi-frame editorial bridal stills.',
    contentHTML: `
    <p class="lead text-base sm:text-lg text-slate-700 leading-relaxed font-normal mb-6">
      South Indian bridal photography is celebrated for its breathtaking visual splendor—rich crimson and emerald Kanjivaram silk sarees, ornate 22k yellow gold temple jewelry, fragrant white jasmine garlands (gajra), and majestic heritage architecture. However, general AI image models frequently default to generic party wear with synthetic glitter and inaccurate drapery.
    </p>

    <p class="text-slate-700 leading-relaxed mb-6">
      By incorporating specific textile nomenclature (like <em>Kanjivaram brocade, pure gold zari border</em>) and exact jewelry terminology (like <em>Maang Tikka, Jhumkas, Kasu Mala, Vaddanam</em>), you can generate magazine-grade bridal portraits. Discover our curated <a href="/girls-prompts" class="text-emerald-600 font-semibold hover:underline">Girls Prompts Gallery on PromptsOne</a> or use our verified copy-paste templates below.
    </p>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">01.</span> Ultra-Realistic Golden Hour Bridal Close-Up
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      Inspired by our top-ranking reference prompt <a href="https://promptsone.com/" class="text-emerald-600 font-semibold hover:underline">"Golden Bride"</a>, this prompt captures the bride in dramatic morning sunlight, emphasizing natural skin pores, delicate kohl eyeliner, and glistening ruby-studded temple jewelry.
    </p>

    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 1: "Golden Bride" Magazine Portrait</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">9:16 Vertical</span>
      </div>
      <p class="text-xs text-slate-500 mb-2 font-medium">Captures high micro-detail on silk weave, gold carvings, and realistic skin texture.</p>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Ultra-realistic, cinematic portrait close-up of a stunning South Indian bride on her wedding morning. 
Attire & Jewelry: Dressed in a rich crimson-red and burnt-gold Kanjivaram silk saree with an opulent gold zari border draped over her shoulder. Authentic 22k antique temple jewelry including an intricate gold Maang Tikka (Nethi Chutti) resting along her hair parting, a delicate nose ring (mookuthi) with ruby accents, dangling South Indian jhumkas, and a multilayered ruby-and-emerald studded gold choker. Her hair is styled in a neat center part with a fresh garland of white jasmine flowers framing her crown.
Camera & Lighting: Shot on 85mm portrait prime lens at f/1.4, rich natural skin texture with subtle pores, natural matte bridal makeup with kohl-lined winged eyes. Warm golden-hour rim light highlighting her cheekbones, temple jewelry, and baby hairs, with an out-of-focus background of carved temple pillars.
Identity Rule: Keep the exact facial features and identity of the person from the uploaded reference image, maintaining genuine bone structure, lip shape, and natural Indian skin tones without whitening or oversaturation.
Aspect Ratio: 9:16 vertical frame (1080x1920).
Negative Constraints: western bridal dress, generic costume jewelry, plastic airbrushed skin, disfigured eyes, multiple ears, distorted nose ring, extra fingers, low resolution.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">02.</span> Luxury 3-Frame Editorial Bridal Collage
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      A massive trend on Instagram Reels is the vertical 3-frame editorial collage showing the bride getting ready, a candid laughing shot, and an elegant side-profile. This technique originates from PromptsOne's <a href="https://promptsone.com/" class="text-emerald-600 font-semibold hover:underline">"Photography still"</a> prompt layout.
    </p>

    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 2: Editorial 3-Frame Bridal Still</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">9:16 Vertical Collage</span>
      </div>
      <p class="text-xs text-slate-500 mb-2 font-medium">Generates a multi-perspective triptych while locking the exact facial identity across frames.</p>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>A luxury high-fashion South Indian bridal photography still structured as a vertical 3-frame triptych collage. 
- Top Frame: Macro close-up of the bride's henna-patterned hands adjusting an antique ruby gold jhumka earring.
- Middle Frame: Front-facing candid medium shot of the bride smiling warmly, wearing a royal emerald-green and gold Kanjivaram saree, complete with gold Vaddanam waist belt and layered Kasu Mala.
- Bottom Frame: Cinematic side-profile portrait looking down serenely, showcasing the long traditional braid adorned with golden jada billalu and thick white jasmine gajra flowers.
Lighting & Atmosphere: Soft indoor morning ambient light mixed with warm chandelier highlights. Color-graded with film warmth, deep shadows, and rich gold tones.
Identity Rule: Across all three panels, strictly preserve the identical facial identity, facial structure, skin tone, and features of the bride from the provided reference image.
Aspect Ratio: 9:16 vertical layout.
Negative Constraints: disjointed faces, mismatched jewelry, modern western clothing, cartoon render, distorted hands, blurry jewelry details.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">03.</span> Festive Royal Blue Traditional Saree
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      For pre-wedding celebrations such as Sangeet or festive puja days, pairing royal blue silk with temple gold motifs creates majestic visual contrast. Check out our <a href="/festivals" class="text-emerald-600 font-semibold hover:underline">Festivals Prompts Library</a> for additional traditional celebration ideas.
    </p>

    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 3: Royal Blue Saree Heritage Courtyard</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">4:5 Portrait</span>
      </div>
      <p class="text-xs text-slate-500 mb-2 font-medium">Ideal for Instagram grid portraits and digital wedding invitation cards.</p>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Full-body portrait of an Indian woman in a rich royal-blue Banarasi silk saree with heavy silver-gold zari floral vines and a magenta border. She stands near an ornate carved wooden door of an ancestral heritage courtyard decorated with marigold garlands and brass urlis filled with floating petals and diyas.
Jewelry: Modern heritage polki choker, delicate bangles on both wrists, and a minimalist bindi.
Camera: 50mm portrait prime lens, f/2.2 aperture, soft natural daylight, sharp focus on fabric weave and zari sheen, warm shadow gradients.
Identity Rule: Keep the exact facial features and identity of the person from the uploaded reference image with natural skin pores and realistic expressions.
Aspect Ratio: 4:5 portrait frame.
Negative Constraints: 3D render, over-processed smooth skin, neon glow, extra arms, deformed hands, cheap fabric texture.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">04.</span> Frequently Asked Questions (FAQ)
    </h2>
    <div class="space-y-4 mb-8">
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">How do I prevent the jewelry from looking like cheap yellow plastic?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Always specify "antique 22k yellow temple gold jewelry with ruby and emerald accents" and add negative constraints for "cheap costume jewelry, neon yellow gold, plastic render".</p>
      </div>
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">Can I generate bridal photos for my own face?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Yes! Simply upload a clear front-facing portrait to Google Gemini or ChatGPT and paste any prompt above. The built-in identity rule protects your exact facial anatomy.</p>
      </div>
    </div>
    `
  },
  {
    slug: 'keep-exact-same-face-chatgpt-gemini-ai-images',
    title: 'How to Keep the Exact Same Face in ChatGPT & Gemini AI Images',
    seoTitle: 'How to Keep the Exact Same Face in ChatGPT & Gemini AI Images | PromptsOne',
    seoDesc: 'Master character facial consistency in ChatGPT, Gemini, and Midjourney. Learn the identity preservation formula, multi-frame triptychs, and negative prompt rules.',
    seoKeywords: 'keep same face in chatgpt images, consistent character ai prompt, gemini image facial consistency, preserve face identity ai generator, same face midjourney flux, promptsone tutorials',
    author: 'PromptsOne Editorial',
    category: 'Guides',
    readingTime: '7 min read',
    status: 'published',
    featuredImage: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=1200&q=80',
    summary: 'Overcome the AI face-swapping hurdle once and for all. Learn the proven prompt engineering formula to lock facial identity across different outfits, camera angles, and art mediums.',
    contentHTML: `
    <p class="lead text-base sm:text-lg text-slate-700 leading-relaxed font-normal mb-6">
      The single most frustrating limitation for AI creators, content marketers, and digital storytellers is <strong>facial inconsistency</strong>. You generate a stunning visual of yourself or a fictional avatar, but the moment you prompt a change in outfit, background, or lighting, the AI delivers a completely different face.
    </p>

    <p class="text-slate-700 leading-relaxed mb-6">
      Generative diffusion models synthesize images from random latent noise on every generation. To force the model to anchor facial geometry across multiple images, you must employ strict structural anchoring rules. Here is the step-by-step masterclass developed on <a href="https://promptsone.com/" class="text-emerald-600 font-semibold hover:underline">PromptsOne</a>.
    </p>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">01.</span> The Identity Anchor Formula
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      Never use ambiguous phrasing like <em>"make it look like me"</em>. Instead, copy and append our standardized **Identity Anchor Clause** directly into your prompts:
    </p>

    <div class="p-4 sm:p-5 rounded-2xl bg-emerald-950 text-emerald-100 font-mono text-xs sm:text-sm leading-relaxed border border-emerald-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap mb-6"><code>Identity Preservation Rule: Strictly preserve the exact facial identity, bone structure, eye shape, nose bridge, lip contours, skin undertone, and distinguishing facial marks from the uploaded reference image. Do not alter the subject's face shape or replace it with a generic face model.</code></div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">02.</span> Locking Identity in High-Contrast Portraits
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      Testing your facial anchor under dramatic shadows proves its robustness. Inspired by PromptsOne's <a href="/collections" class="text-emerald-600 font-semibold hover:underline">"Golden Shadow"</a> collection, this prompt forces the AI to carve high-contrast lighting while retaining true human facial likeness.
    </p>

    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 1: "Golden Shadow" Chiaroscuro Face Test</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">9:16 Vertical</span>
      </div>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>A dramatic chiaroscuro portrait of the subject captured in low-key studio lighting. Half of the face is embraced by soft deep shadows, while the opposite profile is sculpted by an intense golden-amber rim light. 
Atmosphere: Volumetric smoke haze, 85mm lens, f/1.8, cinematic studio film still, high micro-contrast, authentic skin pores and fine eyelashes.
Identity Preservation Rule: Keep the exact facial features and identity of the person from the uploaded reference image. Do not reshape the jawline, nose, or eyes. The facial likeness must remain 100% recognizable beneath the lighting.
Aspect Ratio: 9:16 vertical framing.
Negative Constraints: cartoon, plastic skin, flat lighting, altered facial proportions, distorted ears, asymmetric gaze.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">03.</span> Preserving Identity Across Art Mediums (Watercolor Test)
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      Can your face be turned into an art medium without disappearing? Based on our popular <a href="/boys-prompts" class="text-emerald-600 font-semibold hover:underline">"College vibes"</a> artwork, this template shows how to render someone into hand-painted watercolor while keeping their distinct facial contours.
    </p>

    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 2: Expressive Watercolor Identity Preservation</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">4:5 Portrait</span>
      </div>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Hand-painted expressive watercolor portrait of the subject sitting in a sunlit university courtyard. Soft translucent crimson watercolor washes bleed gently into cold-press textured paper. 
Medium Details: Visible graphite sketch outlines, organic paint drips, soft color granulation, vibrant natural tones.
Identity Preservation Rule: Retain the exact facial likeness, distinctive eyes, and facial proportions of the subject from the reference image, rendered faithfully in an illustrative watercolor style.
Aspect Ratio: 4:5 portrait ratio.
Negative Constraints: 3D render, digital airbrush, photorealistic photograph, altered facial anatomy.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">04.</span> The Multi-Angle Collage Technique (3-Perspective Lock)
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      When you generate a 3-frame collage like our <a href="https://promptsone.com/" class="text-emerald-600 font-semibold hover:underline">"Photography still"</a> framework, the model must maintain 3D spatial consistency across multiple views in a single pass.
    </p>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">05.</span> Essential Negative Prompts for Consistent Faces
    </h2>
    <div class="p-4 sm:p-5 rounded-2xl bg-rose-950 text-rose-100 font-mono text-xs leading-relaxed border border-rose-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap mb-6"><code>Negative Prompt: morphed face, asymmetric eyes, divergent gaze, plastic airbrushed skin, smoothed pores, multiple noses, extra teeth, distorted jawline, cartoon rendering, uncanny valley, swapped face, generic face replacement.</code></div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">06.</span> Frequently Asked Questions (FAQ)
    </h2>
    <div class="space-y-4 mb-8">
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">Does this technique work in both ChatGPT and Google Gemini?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Yes. Both models use multi-modal vision encoders that analyze your attached image and obey direct structural identity constraints in the text prompt.</p>
      </div>
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">What kind of photo gives the best reference?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">A high-resolution, front-facing headshot in natural, even daylight with neutral facial expression gives the model the cleanest facial landmarks to anchor onto.</p>
      </div>
    </div>
    `
  },
  {
    slug: 'viral-9-16-vertical-ai-prompts-instagram-reels-shorts',
    title: 'Viral 9:16 Vertical AI Prompts for Instagram Reels & Shorts',
    seoTitle: 'Viral 9:16 Vertical AI Prompts for Instagram Reels & Shorts | PromptsOne',
    seoDesc: 'Generate viral 9:16 vertical AI images for Instagram Reels and YouTube Shorts. Copy tested prompts for street fashion, dramatic lighting, and safe-zone layouts.',
    seoKeywords: '9:16 ai image prompts, instagram reels ai image prompts, vertical ai prompts youtube shorts, aesthetic street style ai prompt, viral tiktok ai images, promptsone',
    author: 'PromptsOne Editorial',
    category: 'Prompting',
    readingTime: '6 min read',
    status: 'published',
    featuredImage: 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?auto=format&fit=crop&w=1200&q=80',
    summary: 'Level up your short-form video engagement with viral 9:16 vertical AI prompts. Master UI safe zones, mobile wallpaper aesthetics, and cinematic vertical framing for Instagram Reels and Shorts.',
    contentHTML: `
    <p class="lead text-base sm:text-lg text-slate-700 leading-relaxed font-normal mb-6">
      Over 80% of all content consumed on mobile devices is viewed vertically. Whether you are creating video hooks for Instagram Reels, visuals for YouTube Shorts, or viral mobile wallpapers, the standard 16:9 landscape or 1:1 square crop no longer cuts it. 
    </p>

    <p class="text-slate-700 leading-relaxed mb-6">
      Crafting vertical 9:16 (1080x1920) imagery requires prompt architecture that takes advantage of vertical perspective: towering architectural leading lines, centered subjects inside the UI safe zone, and high-contrast lighting that stops thumbs mid-scroll. Explore our top tested templates below, curated from the <a href="https://promptsone.com/" class="text-emerald-600 font-semibold hover:underline">PromptsOne Gallery</a>.
    </p>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">01.</span> Mobile Safe Zones: The Rules of 9:16 Composition
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      When prompting for Reels and TikTok, never place focal points near the screen edges. Reserve the top 15% (status bar and search icons) and bottom 25% (creator handle, captions, audio track) for app overlays.
    </p>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">02.</span> Aesthetic Neutral Street Style (Safe-Zone Centered)
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      Neutral streetwear combined with warm golden-hour rim lighting generates unmatched save-and-share metrics. Inspired by our <a href="/couple-prompts" class="text-emerald-600 font-semibold hover:underline">"Golden Hour Street Style Couple Photography ❤️"</a> template.
    </p>

    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 1: Full-Length 9:16 Mobile Street Photography</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">9:16 Vertical</span>
      </div>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Full-length 9:16 vertical mobile wallpaper photography of a stylish young couple standing together on a sunlit city street. The man wears an oversized minimalist cream hoodie, dark grey relaxed denim, and retro designer sneakers. The woman wears a matching aesthetic cream cropped pullover, beige wide-leg trousers, and vintage sneakers, holding an iced matcha cup.
Environment & Lighting: Sun setting behind modern architectural buildings, producing a bright golden-hour rim light on their silhouettes and hair. Shallow depth of field, 35mm lens, f/1.8 aperture, natural film grain, realistic clothing folds.
Composition: Perfectly composed for 9:16 full-screen mobile view with subjects centered in the middle third safe zone.
Identity Rule: Keep the exact facial features and identity of both individuals from the uploaded reference photos; maintain true eye shape, jawline, and natural expressions.
Aspect Ratio: 9:16 vertical (1080x1920).
Negative Constraints: cropped heads, cut-off feet, distorted shoes, fake skin gloss, blurry hands, deformed fingers, oversaturated colors.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">03.</span> Scroll-Stopping Amber Rim-Lit Portrait
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      Dark background images with crisp amber rim lighting achieve the highest click-through rates (CTR) for Reel covers. Tested from our <a href="/collections" class="text-emerald-600 font-semibold hover:underline">"Golden Shadow"</a> collection.
    </p>

    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 2: Dark Cinematic Amber Rim Light</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">9:16 Vertical</span>
      </div>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Cinematic 9:16 vertical portrait of an intense male portrait in total darkness, illuminated by an ultra-crisp golden neon rim light from the side. The amber-gold light traces the sharp jawline, temple, and cheekbone, leaving the rest of the silhouette in velvet black shadow.
Atmosphere: Subtle atmospheric dust motes floating in the light beam, sharp 85mm prime lens focus, f/1.4, extreme micro-detail on skin texture and eyelashes.
Composition: Vertical composition leaving negative dark space at the top and bottom for text overlays and typography.
Identity Rule: Strictly preserve the exact facial geometry, nose contour, and facial identity from the uploaded reference image.
Aspect Ratio: 9:16 vertical framing.
Negative Constraints: flat lighting, full frontal illumination, cartoon aesthetic, oversmoothed skin, extra ears, disfigured features.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">04.</span> 2D Anime Twilight Balcony (Lo-Fi Reel Background)
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      For soothing audio trends and motivational voiceovers, this 2D Japanese anime visual creates an immersive backdrop. Inspired by our featured <a href="/anime" class="text-emerald-600 font-semibold hover:underline">"Blue Elegance-Anime"</a> style.
    </p>

    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 3: Peaceful Twilight Anime Balcony</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">9:16 Vertical</span>
      </div>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>A peaceful 2D Japanese anime vertical illustration of a young woman looking out from a high-rise balcony at twilight. Soft twilight gradient sky transitioning from deep violet to soft peach, with warm city lights twinkling below.
Artistic Style: Hand-drawn cel-animation aesthetic, Makoto Shinkai style, delicate linework, pastel color grading, cozy nostalgic atmosphere.
Composition: Vertical 9:16 mobile wallpaper layout with ample negative sky space at the top.
Aspect Ratio: 9:16 vertical frame.
Negative Constraints: 3D CGI render, photorealism, gritty textures, harsh shadows, broken perspective.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">05.</span> Frequently Asked Questions (FAQ)
    </h2>
    <div class="space-y-4 mb-8">
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">How can I turn these vertical stills into video Reels?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Import the generated 9:16 still into video tools like Kling AI, Runway Gen-3, or Luma Dream Machine with a simple motion prompt like "subtle breeze blowing hair, ambient lens flare" for a flawless looping video.</p>
      </div>
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">What pixel resolution is 9:16 aspect ratio?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">The native resolution is 1080x1920 pixels (Full HD vertical) or 2160x3840 pixels (4K vertical).</p>
      </div>
    </div>
    `
  },
  {
    slug: '2d-anime-vs-watercolor-vs-charcoal-ai-art-styles',
    title: '2D Japanese Anime vs. Watercolor vs. Charcoal AI Art Styles: Prompting Masterclass',
    seoTitle: '2D Anime vs. Watercolor vs. Charcoal AI Art Styles | PromptsOne',
    seoDesc: 'Master 2D Japanese anime, hand-painted watercolor, and charcoal sketch AI art styles. Learn exact prompt keywords to prevent 3D CGI drift and achieve authentic art textures.',
    seoKeywords: 'anime vs watercolor ai art styles, ai art styles prompts, 2d japanese anime ai prompt, hand painted watercolor prompt, charcoal sketch ai image generator, promptsone anime',
    author: 'PromptsOne Editorial',
    category: 'Tutorials',
    readingTime: '7 min read',
    status: 'published',
    featuredImage: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=1200&q=80',
    summary: 'Prevent the plastic 3D CGI drift in modern AI image generators. Learn the precise medium keywords, paper textures, and negative constraints to create authentic 2D anime, watercolors, and charcoal art.',
    contentHTML: `
    <p class="lead text-base sm:text-lg text-slate-700 leading-relaxed font-normal mb-6">
      Modern diffusion models like Midjourney v6, ChatGPT DALL-E 3, and Google Gemini are heavily trained on 3D videogame graphics and photorealistic photography. Consequently, when you prompt for a "watercolor painting" or "anime illustration," the model often produces a shiny, semi-realistic 3D character with plastic highlights.
    </p>

    <p class="text-slate-700 leading-relaxed mb-6">
      To achieve authentic artistic fidelity, you must explicitly prompt for physical medium properties: pigment granulation, tooth of the paper, line weight, and deliberate negative constraints. Below is a comparative masterclass analyzing three top styles from the <a href="https://promptsone.com/" class="text-emerald-600 font-semibold hover:underline">PromptsOne Platform</a>: <strong>2D Japanese Anime</strong>, <strong>Expressive Watercolor</strong>, and <strong>Fine-Art Charcoal</strong>.
    </p>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">01.</span> Style Trigger & Negative Constraint Cheat Sheet
    </h2>
    <div class="overflow-x-auto my-6">
      <table class="w-full text-xs sm:text-sm text-left border border-slate-200 rounded-xl overflow-hidden">
        <thead class="bg-slate-100 font-bold text-slate-700 border-b border-slate-200">
          <tr>
            <th class="p-3">Art Style</th>
            <th class="p-3">Key Trigger Keywords</th>
            <th class="p-3">Paper / Texture Cues</th>
            <th class="p-3">Mandatory Negative Constraints</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100 text-slate-600">
          <tr>
            <td class="p-3 font-bold text-slate-900">2D Japanese Anime</td>
            <td class="p-3">Cel shading, Makoto Shinkai style, clean 2D linework</td>
            <td class="p-3">Matte gouache background, flat color fills</td>
            <td class="p-3">no 3D render, no CGI, no photorealism</td>
          </tr>
          <tr>
            <td class="p-3 font-bold text-slate-900">Hand-Painted Watercolor</td>
            <td class="p-3">Wet-on-wet washes, pigment pooling, dry brush edges</td>
            <td class="p-3">300gsm cold-press rough paper grain, graphite marks</td>
            <td class="p-3">no digital airbrush, no vector lines, no gloss</td>
          </tr>
          <tr>
            <td class="p-3 font-bold text-slate-900">Charcoal & Graphite</td>
            <td class="p-3">Vine charcoal smudges, 6B cross-hatching, chiaroscuro</td>
            <td class="p-3">Rough tooth vellum paper, raw charcoal dust</td>
            <td class="p-3">no color, no sepia, no smooth gradients</td>
          </tr>
        </tbody>
      </table>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">02.</span> Pure 2D Japanese Anime Prompt
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      Tested on our reference prompt <a href="/anime" class="text-emerald-600 font-semibold hover:underline">"Blue Elegance-Anime"</a> and <a href="/anime" class="text-emerald-600 font-semibold hover:underline">"Rainy Romance-Anime"</a>, this prompt forces flat cel-shading and hand-painted gouache scenery.
    </p>

    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 1: Pure 2D Theatrical Anime Landscape</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">9:16 Vertical</span>
      </div>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Authentic 2D Japanese anime illustration of a young couple standing on a hillside overlooking a seaside town at sunset. The woman is dressed in an elegant royal-blue traditional outfit with delicate gold border details; the man wears a crisp white linen kurta.
Art Technique: Traditional hand-drawn cel animation, flat clean color shading, crisp delicate outline linework, painted gouache cloudscapes with vibrant orange and purple twilight gradients. Luminous sunbeams reflecting off the ocean waves.
Identity Preservation: Adapt the facial proportions and hairstyle of the subjects from the uploaded reference photos into a faithful 2D anime interpretation.
Aspect Ratio: 9:16 vertical ratio (1080x1920).
Negative Constraints: 3D model, CGI rendering, photorealistic skin, oily gloss, plastic texture, western comic art, blurry line art, bad hands.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">03.</span> Organic Hand-Painted Watercolor Prompt
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      Inspired by PromptsOne's <a href="/couple-prompts" class="text-emerald-600 font-semibold hover:underline">"College vibes"</a> portrait, this prompt delivers authentic water blooms and rough paper texture.
    </p>

    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 2: Cold-Press Rough Watercolor Couple</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">4:5 Portrait</span>
      </div>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>A delicate, hand-painted watercolor portrait of a young couple sharing a lighthearted moment on a park bench. The woman wears a soft crimson salwar suit with translucent watercolor folds; the man wears a subtle checkered cotton shirt with washed indigo tones.
Medium Characteristics: Painted on heavy 300gsm cold-press rough watercolor paper with visible paper grain. Wet-on-wet color bleeding around the edges, soft pigment blooms, spontaneous paint splatters, and raw graphite preliminary pencil sketch marks visible beneath the paint washes.
Identity Preservation: Preserve the exact facial identity, bone structure, and warm smiles from the reference image, rendered organically through loose expressive watercolor brushwork.
Aspect Ratio: 4:5 portrait frame.
Negative Constraints: digital art, airbrushing, vector graphics, 3D render, solid plastic fills, sharp photorealism, muddy colors.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">04.</span> Emotional Fine-Art Charcoal Sketch Prompt
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      Modeled after our celebrated <a href="https://promptsone.com/" class="text-emerald-600 font-semibold hover:underline">"Eternal Embrace-Couple"</a> artwork, this template produces powdery blacks and textured paper highlights without needing colors.
    </p>

    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 3: Raw Vine Charcoal & Graphite Portrait</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">9:16 Vertical</span>
      </div>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Fine-art expressive charcoal and graphite sketch of an intimate portrait. The subjects' faces are framed in soft, tender proximity with intense emotional connection.
Medium Characteristics: Created with soft vine charcoal and dark 6B graphite pencils on textured cream-toned vellum paper. Evident cross-hatching, smudged fingerprint shading for soft skin gradients, and bold, energetic charcoal contour strokes. High-contrast chiaroscuro with deep velvet blacks and bright erased paper highlights. Completely monochromatic.
Identity Preservation: Keep the exact facial features, nose bridge, eye shape, and jawline contours from the reference photo completely intact and recognizable.
Aspect Ratio: 9:16 vertical composition.
Negative Constraints: color, sepia tint, digital smooth gradients, 3D CGI rendering, computer graphics, clean vector lines, distorted anatomy.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">05.</span> Frequently Asked Questions (FAQ)
    </h2>
    <div class="space-y-4 mb-8">
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">Why does Midjourney keep adding 3D effects to my anime prompts?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Modern Midjourney defaults to hyper-detailed renders. Always add <code>--niji 6</code> or <code>--style raw</code> and include "2D cel shading, flat colors --no 3d, photorealism".</p>
      </div>
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">Where can I discover more art style prompt inspirations?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Check out our <a href="/collections" class="text-emerald-600 font-semibold hover:underline">PromptsOne Curated Art Collections</a> for 50+ tested artistic mediums.</p>
      </div>
    </div>
    `
  }
];

async function addBlogs() {
  console.log(`Starting insertion of ${blogs.length} SEO blogs into Firestore via REST API...`);
  const nowIso = new Date().toISOString();

  for (const b of blogs) {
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
      timestamp: { timestampValue: nowIso },
      publishDate: { timestampValue: nowIso }
    };

    const url = `https://firestore.googleapis.com/v1/projects/promptsverse-ai/databases/(default)/documents/blogs/${encodeURIComponent(b.slug)}`;
    const res = await fetch(url, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ fields })
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Failed to insert blog ${b.slug}: ${res.status} ${res.statusText} - ${errText}`);
    }

    const data = await res.json();
    console.log(`✅ Successfully saved to Firestore: ${b.title} [slug: ${b.slug}]`);
  }
  console.log('🎉 All 5 SEO blogs successfully written to Firestore database!');
  process.exit(0);
}

addBlogs().catch(err => {
  console.error('❌ Failed to insert blogs:', err);
  process.exit(1);
});
