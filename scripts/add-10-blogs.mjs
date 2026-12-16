import { readFileSync } from 'fs';
import { join } from 'path';

const configPath = join(process.env.USERPROFILE, '.config', 'configstore', 'firebase-tools.json');
const firebaseToolsConfig = JSON.parse(readFileSync(configPath, 'utf8'));
const token = firebaseToolsConfig.tokens.access_token;

const blogs = [
  {
    slug: 'best-boys-ai-portrait-streetwear-prompts-chatgpt-gemini',
    title: 'Best Boys AI Portrait & Streetwear Prompts for ChatGPT & Gemini (2026)',
    seoTitle: 'Best Boys AI Portrait & Streetwear Prompts (2026) | PromptsOne',
    seoDesc: 'Copy the best boys AI portrait and streetwear prompts for ChatGPT and Gemini. Generate sharp urban fashion, studio rim-light, and candid campus looks with your own face.',
    seoKeywords: 'boys ai photo prompts, men portrait ai prompts, streetwear ai image prompt, chatgpt boys photo editing prompt, gemini boys prompt, promptsone boys prompts',
    author: 'PromptsOne Editorial',
    category: 'Tutorials',
    readingTime: '6 min read',
    status: 'published',
    featuredImage: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=1200&q=80',
    summary: 'Upgrade your solo portraits with our curated boys AI prompt collection. Copy ready-to-paste ChatGPT & Gemini prompts for urban streetwear, studio chiaroscuro, and relaxed college campus vibes.',
    contentHTML: `
    <p class="lead text-base sm:text-lg text-slate-700 leading-relaxed font-normal mb-6">
      Creating sharp, natural male portraits with generative AI is tricky. Without precise lens, fabric, and skin-texture descriptors, ChatGPT and Google Gemini often smooth out jawlines, invent plastic hair, or turn casual outfits into stiff mannequin catalogs.
    </p>

    <p class="text-slate-700 leading-relaxed mb-6">
      Whether you are refreshing your Instagram DP, building a personal brand mood board, or testing creative photography styles, the secret lies in pairing grounded wardrobe textures (heavyweight cotton, corduroy, silver watch hardware) with directional natural lighting. Explore hundreds of verified styles in our <a href="/boys-prompts" class="text-emerald-600 font-semibold hover:underline">Boys Prompts Library on PromptsOne</a> or copy the top templates below.
    </p>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">01.</span> Urban Varsity Streetwear Portrait (Candid City Look)
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      Street-level 35mm photography with warm storefront bokeh makes portraits look effortlessly real. Keep posture relaxed—hands in pockets, natural shoulder tilt, and authentic textile creasing.
    </p>

    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 1: Golden-Hour City Streetwear Boy Portrait</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">9:16 Vertical</span>
      </div>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Candid street-style medium-full portrait of a young man standing casually near a modern glass cafe storefront during golden hour.
Wardrobe: Wearing an oversized olive-green and cream wool varsity jacket layered over a crisp heavyweight white crew-neck tee, relaxed slate-grey cargo trousers, and clean minimal white leather sneakers. A brushed silver wristwatch on his left wrist.
Camera &amp; Lighting: Shot on 50mm f/1.8 prime lens, natural shallow depth of field, warm afternoon sunlight catching one side of his hair and jawline, realistic skin pores, subtle stubble detail, zero artificial airbrushing.
Identity Rule: Keep the exact facial features, eye shape, nose contour, hairstyle, and identity of the person from the uploaded reference image.
Aspect Ratio: 9:16 vertical (1080x1920).
Negative Constraints: plastic skin, overly smooth face, distorted fingers, extra limbs, distorted watch face, uncanny eyes, heavy saturation.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">02.</span> High-Contrast "Golden Shadow" Editorial Studio Look
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      Inspired by our popular <a href="/prompt/golden-shadow" class="text-emerald-600 font-semibold hover:underline">Golden Shadow</a> blueprint, low-key rim lighting sculpts facial cheekbones while preserving complete facial likeness in dark studio environments.
    </p>

    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 2: Dramatic Amber Rim-Light Studio Portrait</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">9:16 Vertical</span>
      </div>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Moody editorial studio close-up portrait of a young man against a matte charcoal-black backdrop. A single crisp amber-gold rim light illuminates the right temple, cheekbone, and collar edge while the opposite side fades into soft velvet shadow.
Outfit: Black matte turtleneck sweater under a tailored dark wool coat.
Camera: 85mm portrait lens, f/1.4, razor-sharp focus on iris catchlights and natural skin micro-texture, cinematic film grain.
Identity Rule: Strictly preserve the exact facial features, jawline, eyebrow shape, and identity from the uploaded reference photo without altering bone structure.
Aspect Ratio: 9:16 vertical.
Negative Constraints: cartoon style, flat flash lighting, airbrushed skin, swapped face, asymmetric eyes, blurry edges.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">03.</span> Relaxed Campus &amp; Cafe Sketch Aesthetic
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      Prefer artistic illustration over photography? Combine checked shirts and casual backpacks with textured watercolor or graphite shading like our <a href="/prompt/watercolor-pencil-sketch-portrait-elegant-indian-boy" class="text-emerald-600 font-semibold hover:underline">Watercolor Pencil Sketch Boy Portrait</a>.
    </p>

    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 3: Sunlit Campus Watercolor &amp; Graphite Portrait</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">4:5 Portrait</span>
      </div>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Hand-painted watercolor and fine graphite pencil sketch of a young man leaning comfortably near sunlit brick college pillars with a leather strap backpack over one shoulder. Wearing an open navy-and-white checkered linen shirt over a white tee.
Medium Texture: Visible 300gsm cold-press watercolor paper grain, soft indigo and warm ochre pigment washes, expressive pencil cross-hatching in shadows.
Identity Rule: Faithfully preserve the subject's exact facial likeness, smile, and hair volume from the reference photo inside the artistic medium.
Aspect Ratio: 4:5 portrait frame.
Negative Constraints: 3D CGI render, shiny plastic gloss, photorealistic background, distorted limbs.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">04.</span> Quick Tips for Natural Male Portraits
    </h2>
    <ul class="space-y-2.5 text-slate-700 mb-6 list-disc pl-5">
      <li><strong>Avoid Over-Polished Adjectives:</strong> Skip words like "perfect flawless skin" or "supermodel". Use <em>"natural skin pores, authentic lighting, subtle film grain"</em> instead.</li>
      <li><strong>Layer Clothing Materials:</strong> Naming exact fabrics like matte cotton, denim, or wool prevents the AI from rendering shiny synthetic clothes.</li>
      <li><strong>Explore More:</strong> Browse all styles in <a href="/boys-prompts" class="text-emerald-600 font-semibold hover:underline">Boys Prompts</a> or read our <a href="/blog/keep-exact-same-face-chatgpt-gemini-ai-images" class="text-emerald-600 font-semibold hover:underline">Same Face Guide</a>.</li>
    </ul>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">05.</span> Frequently Asked Questions (FAQ)
    </h2>
    <div class="space-y-4 mb-8">
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">Which tool keeps beard and hairstyle details cleanest?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Both ChatGPT (GPT-4o) and Google Gemini handle facial hair accurately when you upload a well-lit front-facing photo and specify "keep exact hairstyle and beard contour from reference image."</p>
      </div>
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">What aspect ratio works best for WhatsApp and Instagram DPs?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Use 1:1 (square) for circular profile pictures so your face stays centered, or 4:5 for standard Instagram feed portraits.</p>
      </div>
    </div>
    `
  },
  {
    slug: 'aesthetic-girls-ai-photo-editing-prompts-solo-portraits',
    title: 'Aesthetic Girls AI Photo Editing Prompts for Solo Portraits & DPs',
    seoTitle: 'Aesthetic Girls AI Photo Editing Prompts (2026) | PromptsOne',
    seoDesc: 'Discover aesthetic girls AI photo editing prompts for ChatGPT and Gemini. Copy ready-to-use solo portrait, floral garden, studio editorial, and watercolor DP templates.',
    seoKeywords: 'girls ai photo editing prompts, women portrait ai prompts, aesthetic dp ai prompts, chatgpt girls photo prompt, gemini solo portrait prompt, promptsone girls prompts',
    author: 'PromptsOne Editorial',
    category: 'Guides',
    readingTime: '6 min read',
    status: 'published',
    featuredImage: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=1200&q=80',
    summary: 'Turn ordinary selfies into aesthetic solo portraits with ChatGPT and Google Gemini. Copy tested prompts for soft pastel garden portraits, minimalist studio stills, and serene watercolor frames.',
    contentHTML: `
    <p class="lead text-base sm:text-lg text-slate-700 leading-relaxed font-normal mb-6">
      Solo portrait prompts are among the most searched creative blueprints on <a href="/girls-prompts" class="text-emerald-600 font-semibold hover:underline">PromptsOne Girls Prompts</a>. From sunlit lavender gardens and aesthetic cafe moments to timeless black-and-white fine-art stills, the right prompt transforms an everyday selfie into an editorial masterpiece—without distorting your natural face.
    </p>

    <p class="text-slate-700 leading-relaxed mb-6">
      Below are four high-performing solo portrait templates crafted for ChatGPT (GPT-4o) and Google Gemini, pairing delicate lighting balance with genuine facial identity preservation.
    </p>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">01.</span> Light &amp; Bright Daylight Window Still
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      Inspired by our community hit <a href="/prompt/solo-still-light-and-bright-look" class="text-emerald-600 font-semibold hover:underline">Solo Still Light and Bright Look</a>, soft window diffusion produces flattering highlights, airy pastel tones, and zero harsh shadows.
    </p>

    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 1: Airy Natural Window Light Portrait</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">4:5 Portrait</span>
      </div>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Bright, airy lifestyle portrait of a young woman seated near a large sunlit sheer-curtain window in a minimalist cream interior. She wears an effortless pastel ivory linen blouse and delicate gold hoop earrings, resting her chin lightly near a ceramic tea cup.
Lighting &amp; Lens: Soft diffused morning window light, gentle catchlights in eyes, 85mm f/1.8 prime lens, creamy bokeh background, true-to-life skin texture with subtle natural glow.
Identity Rule: Keep the exact facial features, eye shape, nose bridge, natural complexion, and smile of the person from the uploaded reference image.
Aspect Ratio: 4:5 vertical portrait.
Negative Constraints: harsh shadows, plastic airbrushed skin, distorted hands, extra fingers, overly glossy lips, blurry face.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">02.</span> Sunset Golden-Bloom Botanical Portrait
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      Warm golden sunlight filtering through wildflowers delivers dreamy Instagram-ready color harmony, similar to <a href="/prompt/golden-bloom-solo" class="text-emerald-600 font-semibold hover:underline">Golden Bloom-Solo</a>.
    </p>

    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 2: Dreamy Golden-Hour Meadow Portrait</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">9:16 Vertical</span>
      </div>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Cinematic 9:16 portrait of a woman standing in a blooming meadow of soft yellow daisies and wild grass during late sunset. Wearing a flowing sage-green cotton sundress with gentle natural breeze moving stray strands of hair.
Lighting: Backlit golden-hour sunlight creating a warm halo rim light around her silhouette and hair, lens flare kissed with warm amber tones, 50mm f/1.4 photography.
Identity Rule: Strictly retain the exact facial geometry, skin tone, and identity from the uploaded reference photo without face replacement.
Aspect Ratio: 9:16 vertical mobile frame.
Negative Constraints: neon colors, artificial CGI texture, disfigured fingers, blurred eyes, cut-off forehead.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">03.</span> Artistic Watercolor Saree Study (DP Special)
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      For a graceful illustrated profile picture, blend traditional Indian attire with loose watercolor washes inspired by <a href="/prompt/watercolor-saree-portrait-elegant-indian-girl" class="text-emerald-600 font-semibold hover:underline">Watercolor Saree Portrait</a>.
    </p>

    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 3: Pastel Watercolor Ethnic Portrait</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">4:5 Portrait</span>
      </div>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Fine-art hand-painted watercolor illustration of a graceful young woman dressed in a soft blush-pink organza saree with silver floral accents and dainty pearl drop jhumkas.
Artistic Medium: 300gsm textured cotton rag paper, soft wet-on-wet translucent rose and gold washes, fine ink and pencil contour lines highlighting eyelashes and jewelry sparkle.
Identity Rule: Preserve the exact facial proportions, gentle expression, and distinctive eyes from the uploaded selfie inside the watercolor aesthetic.
Aspect Ratio: 4:5 portrait.
Negative Constraints: 3D CGI render, heavy oil paint thickness, digital airbrush, distorted earrings.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">04.</span> Frequently Asked Questions (FAQ)
    </h2>
    <div class="space-y-4 mb-8">
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">How do I keep AI from over-smoothing skin or adding heavy makeup?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Explicitly state <em>"natural matte skin texture with subtle pores"</em> in your positive prompt and add <em>"heavy makeup, airbrushed plastic skin"</em> to your negative constraints.</p>
      </div>
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">Where can I browse bridal saree prompts too?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Check out our full <a href="/blog/south-indian-bridal-traditional-saree-ai-prompts" class="text-emerald-600 font-semibold hover:underline">South Indian Bridal &amp; Traditional Saree Prompts Guide</a> and <a href="/girls-prompts" class="text-emerald-600 font-semibold hover:underline">Girls Prompts Gallery</a>.</p>
      </div>
    </div>
    `
  },
  {
    slug: 'indian-festival-ai-photo-prompts-diwali-holi-ganesh',
    title: 'Indian Festival AI Photo Prompts: Diwali, Holi & Ganesh Chaturthi Ideas',
    seoTitle: 'Indian Festival AI Photo Prompts: Diwali & Holi | PromptsOne',
    seoDesc: 'Celebrate Diwali, Holi, and Ganesh Chaturthi with free Indian festival AI photo prompts for ChatGPT and Gemini. Copy ethnic kurta, saree, diya bokeh, and gulal prompts.',
    seoKeywords: 'indian festival ai prompts, diwali ai photo editing prompts, holi ai image prompts, ganesh chaturthi ai prompts, traditional ethnic ai portraits, promptsone festivals',
    author: 'PromptsOne Editorial',
    category: 'Guides',
    readingTime: '6 min read',
    status: 'published',
    featuredImage: 'https://images.unsplash.com/photo-1604514628550-37477afdf4f3?auto=format&fit=crop&w=1200&q=80',
    summary: 'Create luminous Diwali diya bokeh portraits, vibrant Holi color freeze-frames, and devotional Ganesh Chaturthi festival artwork with copy-ready ChatGPT and Google Gemini prompts.',
    contentHTML: `
    <p class="lead text-base sm:text-lg text-slate-700 leading-relaxed font-normal mb-6">
      Every festive season brings a massive wave of creative portraits across WhatsApp statuses and Instagram feeds. Yet standard AI prompts often misunderstand Indian festive motifs—turning brass earthen diyas into wax candles or blending festival clothing with generic Western styles.
    </p>

    <p class="text-slate-700 leading-relaxed mb-6">
      By specifying authentic cultural props (earthen <em>mitti ke diyas</em>, marigold flower <em>torans</em>, vibrant organic <em>gulal</em> clouds, Chikankari kurtas, and Banarasi silk), you can generate heartwarming, culturally accurate festive portraits. Explore all seasonal ideas in our <a href="/festivals" class="text-emerald-600 font-semibold hover:underline">Festivals Prompts Gallery</a> or use the tested blueprints below.
    </p>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">01.</span> Royal Diwali Earthen Diya &amp; Sparkler Bokeh
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      Inspired by community favorites like <a href="/prompt/diwali-elegance" class="text-emerald-600 font-semibold hover:underline">Diwali Elegance</a> and <a href="/prompt/golden-glow-diwali" class="text-emerald-600 font-semibold hover:underline">Golden Glow Diwali</a>, the key to magical Diwali photos is balancing warm candle-flame key light on the subject's face against rich indigo twilight bokeh.
    </p>

    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 1: Glowing Brass Diya Courtyard Portrait</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">9:16 Vertical</span>
      </div>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Festive evening portrait on a decorated Indian heritage rooftop terrace during Diwali night. The subject is dressed in an embroidered ivory-gold Chikankari silk kurta, gently holding a decorative brass thali illuminated by two glowing earthen clay diyas.
Background &amp; Atmosphere: Strings of warm fairy lights and marigold flower garlands blurred into creamy golden bokeh against a deep twilight blue sky. Soft warm flame light illuminating the smile and hands cleanly.
Camera: 85mm f/1.4 portrait lens, authentic fabric weave detail, natural warm skin undertones.
Identity Rule: Keep the exact facial features, eyes, and identity of the person from the uploaded reference photo.
Aspect Ratio: 9:16 vertical frame.
Negative Constraints: plastic flame, artificial neon colors, western clothing, deformed hands holding thali, extra fingers, overly dark shadows on face.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">02.</span> High-Speed Holi Gulal Color Burst Portrait
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      To prevent the AI from smearing color muddily over eyes, always prompt for dry powdery <em>gulal clouds</em> floating in bright morning sunlight with a fast shutter freeze-frame effect.
    </p>

    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 2: Joyful Sunlight Holi Color Powder Burst</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">4:5 Portrait</span>
      </div>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>High-speed 1/2000s freeze-frame celebration photography during Holi festival in bright morning sunlight. The subject wears a crisp white cotton kurta lightly dusted with vivid magenta, saffron, and turquoise organic gulal powder, laughing joyfully as fine powder clouds float cleanly in mid-air behind them.
Lighting &amp; Detail: Bright crisp daylight backlighting turning suspended color particles translucent and vibrant, subtle tasteful color smudges on cheeks without covering eyes.
Identity Rule: Preserve the exact facial identity, authentic smile, and eye clarity from the uploaded reference image.
Aspect Ratio: 4:5 Instagram portrait.
Negative Constraints: muddy skin, eyes covered in paint, dark gloomy lighting, blurry face, extra hands.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">03.</span> Devotional Ganesh Chaturthi Festive Frame
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      Blend warm saffron traditional garments, jasmine blossoms, and temple architecture inspiration like <a href="/prompt/ganesh-vibes" class="text-emerald-600 font-semibold hover:underline">Ganesh Vibes</a> and <a href="/prompt/festive-glow-anime" class="text-emerald-600 font-semibold hover:underline">Festive Glow-Anime</a>.
    </p>

    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 3: Serene Temple Courtyard Festive Portrait</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">9:16 Vertical</span>
      </div>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Serene golden-hour portrait in a flower-adorned Indian pandal courtyard during Ganesh Chaturthi festivities. Wearing rich silk ethnic attire in warm saffron and maroon tones, hands folded gently in peaceful namaste gesture, surrounded by fragrant fresh orange marigold garlands and softly glowing brass oil lamps.
Camera: 50mm f/1.8 lens, warm golden sunbeams filtering through temple incense mist, natural skin texture.
Identity Rule: Maintain exact facial structure, expressions, and personal features from the uploaded reference image.
Aspect Ratio: 9:16 vertical ratio.
Negative Constraints: distorted folded hands, extra fingers, western attire, harsh artificial flash.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">04.</span> Frequently Asked Questions (FAQ)
    </h2>
    <div class="space-y-4 mb-8">
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">Can I make festive couple portraits too?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Yes! Specify "Subject A (Man)" and "Subject B (Woman)" in coordinated traditional outfits, or browse our <a href="/couple-prompts" class="text-emerald-600 font-semibold hover:underline">Couple Prompts Collection</a>.</p>
      </div>
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">Are these festival prompts free to share on WhatsApp and Reels?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Yes, all prompts on <a href="/festivals" class="text-emerald-600 font-semibold hover:underline">PromptsOne</a> are 100% free for personal and commercial sharing.</p>
      </div>
    </div>
    `
  },
  {
    slug: 'viral-9-16-vertical-ai-prompts-instagram-reels-shorts',
    title: 'Viral 9:16 Vertical AI Prompts for Instagram Reels & Shorts',
    seoTitle: 'Viral 9:16 Vertical AI Prompts for Instagram Reels & Shorts | PromptsOne',
    seoDesc: 'Generate viral 9:16 vertical AI images for Instagram Reels and YouTube Shorts. Copy tested prompts engineered for mobile UI safe zones and high retention.',
    seoKeywords: '9:16 ai image prompts, instagram reels ai image prompts, vertical ai prompts youtube shorts, aesthetic mobile wallpaper prompts, viral tiktok ai images, promptsone',
    author: 'PromptsOne Editorial',
    category: 'Tutorials',
    readingTime: '6 min read',
    status: 'published',
    featuredImage: 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?auto=format&fit=crop&w=1200&q=80',
    summary: 'Boost watch time and saves with 9:16 vertical AI compositions designed for Instagram Reels and YouTube Shorts. Includes UI safe-zone rules and animation-ready prompts.',
    contentHTML: `
    <p class="lead text-base sm:text-lg text-slate-700 leading-relaxed font-normal mb-6">
      Over 80% of short-form social video is viewed vertically in <strong>9:16 (1080x1920 pixels)</strong>. Yet creators often generate 1:1 square or 16:9 widescreen AI visuals, forcing awkward zoom crops that slice off shoes, props, or scenic skies.
    </p>

    <p class="text-slate-700 leading-relaxed mb-6">
      Prompting natively for 9:16 mobile screens lets you control leading lines, negative headroom for on-screen text hooks, and full-body street compositions. Below are battle-tested 9:16 vertical blueprints from the <a href="/" class="text-emerald-600 font-semibold hover:underline">PromptsOne Gallery</a>.
    </p>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">01.</span> Mastering Mobile Safe Zones in AI Prompts
    </h2>
    <ul class="space-y-2 text-slate-700 mb-6 list-disc pl-5">
      <li><strong>Top 15% Negative Space:</strong> Always ask for generous sky, ceiling, or dark backdrop headroom so app headers and hook titles never cover faces.</li>
      <li><strong>Bottom 25% Buffer:</strong> Frame subjects above the lower quarter where Reels usernames, audio tracks, and captions sit.</li>
      <li><strong>Center-Left Focal Weight:</strong> Keep key hand gestures away from the right-edge like/comment button column.</li>
    </ul>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">02.</span> Full-Body Street Style Couple (High Save-Rate Aesthetic)
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      Coordinated neutral streetwear with glowing sunset rim light performs exceptionally well as aesthetic Reel montages. Inspired by <a href="/prompt/golden-hour-street-style-couple-photography" class="text-emerald-600 font-semibold hover:underline">Golden Hour Street Style Couple Photography</a>.
    </p>

    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 1: Vertical 9:16 Urban Street Fashion Couple</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">9:16 Safe-Zone</span>
      </div>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Full-length vertical 9:16 street photography of a stylish young couple walking down a clean sunlit urban avenue. Framed with generous architectural sky headroom at the top 20% for mobile typography safe zones, subjects centered cleanly in the middle third.
Outfits: Coordinating cream heavyweight hoodies, relaxed earth-tone trousers, and crisp vintage white sneakers.
Camera: 35mm lens, f/2.0 aperture, warm late-afternoon backlight creating glowing hair silhouettes and crisp asphalt shadows.
Identity Rule: Keep the exact facial features and identity of both individuals from the uploaded reference images.
Aspect Ratio: 9:16 vertical (1080x1920).
Negative Constraints: cropped feet, cut-off heads, distorted sneakers, extra fingers, blurred eyes.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">03.</span> Loop-Ready 2D Anime Rain Scene (For Audio &amp; Quote Reels)
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      Ambient rain and glowing city puddles look mesmerizing when animated in Kling AI or Runway Gen-3 for chill Lo-Fi Shorts. Explore similar aesthetics in our <a href="/anime" class="text-emerald-600 font-semibold hover:underline">Anime Prompts Library</a>.
    </p>

    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 2: Vertical 2D Anime Twilight Overlook</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">9:16 Vertical</span>
      </div>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>A serene 2D Japanese anime vertical 9:16 illustration of a solitary figure holding a clear umbrella on an elevated pedestrian overpass overlooking glowing Tokyo twilight traffic streaks below.
Art Technique: Makoto Shinkai style hand-painted gouache clouds, soft violet-to-amber sunset sky spanning the upper 35% of the frame, clean 2D cel-shading linework, gentle rain streaks catching warm streetlights.
Aspect Ratio: 9:16 vertical (1080x1920).
Negative Constraints: 3D CGI render, photorealistic skin, oily gloss, cluttered top text area, flat dark sky.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">04.</span> Frequently Asked Questions (FAQ)
    </h2>
    <div class="space-y-4 mb-8">
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">Does ChatGPT or Gemini follow "Aspect Ratio: 9:16" automatically?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">In ChatGPT, writing <em>"vertical portrait 9:16 mobile frame (1080x1920)"</em> consistently triggers tall vertical output (1024x1792). In Google Gemini, explicitly mentioning tall vertical framing keeps subjects uncropped.</p>
      </div>
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">Where can I browse ready-made vertical trending prompts?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Check out our live <a href="/trending" class="text-emerald-600 font-semibold hover:underline">Trending Prompts Feed</a> and <a href="/collections" class="text-emerald-600 font-semibold hover:underline">Curated Collections</a>.</p>
      </div>
    </div>
    `
  },
  {
    slug: 'chatgpt-gpt4o-vs-google-gemini-ai-image-generation-comparison',
    title: 'ChatGPT (GPT-4o) vs. Google Gemini for AI Image Prompts: Complete Comparison',
    seoTitle: 'ChatGPT vs Google Gemini AI Image Prompts (2026) | PromptsOne',
    seoDesc: 'Should you use ChatGPT GPT-4o or Google Gemini Imagen 3 for AI portraits? Compare facial accuracy, prompt adherence, Indian attire rendering, and copy-paste workflows.',
    seoKeywords: 'chatgpt vs gemini ai images, gpt4o vs imagen 3 comparison, best ai for face swap portrait, chatgpt prompts vs gemini prompts, promptsone comparison',
    author: 'PromptsOne Editorial',
    category: 'Comparisons',
    readingTime: '7 min read',
    status: 'published',
    featuredImage: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1200&q=80',
    summary: 'An honest, side-by-side creator test comparing ChatGPT (GPT-4o) and Google Gemini for facial likeness, multi-person couple prompts, traditional attire, and text rendering.',
    contentHTML: `
    <p class="lead text-base sm:text-lg text-slate-700 leading-relaxed font-normal mb-6">
      Every day on PromptsOne, thousands of creators click <strong>Try in ChatGPT</strong> or <strong>Try in Gemini</strong> after copying a prompt blueprint. While both engines accept natural conversational prompts and reference photos, their visual rendering strengths differ sharply depending on what you are creating.
    </p>

    <p class="text-slate-700 leading-relaxed mb-6">
      Should you run your portrait in <a href="/chatgpt" class="text-emerald-600 font-semibold hover:underline">ChatGPT</a> or <a href="/gemini" class="text-emerald-600 font-semibold hover:underline">Google Gemini</a>? Here is our honest engineering breakdown after testing 180+ community prompts across both platforms.
    </p>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">01.</span> Head-to-Head Feature Comparison Table
    </h2>
    <div class="overflow-x-auto my-6">
      <table class="w-full text-xs sm:text-sm text-left border border-slate-200 rounded-xl overflow-hidden">
        <thead class="bg-slate-100 font-bold text-slate-700 border-b border-slate-200">
          <tr>
            <th class="p-3">Capability</th>
            <th class="p-3">ChatGPT (GPT-4o Native Image)</th>
            <th class="p-3">Google Gemini (Imagen 3)</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100 text-slate-600">
          <tr>
            <td class="p-3 font-bold text-slate-900">Single-Face Reference Lock</td>
            <td class="p-3">Excellent for editorial &amp; stylized themes; retains bone structure cleanly</td>
            <td class="p-3">Very strong realistic skin tones &amp; natural lighting blend</td>
          </tr>
          <tr>
            <td class="p-3 font-bold text-slate-900">Two-Person Couple Scenes</td>
            <td class="p-3">Superior role separation when Subject A and Subject B are described clearly</td>
            <td class="p-3">Fast generation; sometimes blends hair or height unless poses differ</td>
          </tr>
          <tr>
            <td class="p-3 font-bold text-slate-900">Indian Bridal &amp; Saree Details</td>
            <td class="p-3">High intricacy on Kanjivaram zari and 22k jewelry patterns</td>
            <td class="p-3">Natural daylight warmth and realistic skin pore rendering</td>
          </tr>
          <tr>
            <td class="p-3 font-bold text-slate-900">2D Anime &amp; Watercolor Styles</td>
            <td class="p-3">Strong adherence to strict negative constraints ("no 3D CGI")</td>
            <td class="p-3">Vibrant color washes; add explicit "2D flat cel-shading" cues</td>
          </tr>
          <tr>
            <td class="p-3 font-bold text-slate-900">Text &amp; Poster Typography</td>
            <td class="p-3">Industry-leading spelling accuracy for poster banners</td>
            <td class="p-3">Good for short titles; keep quotes brief</td>
          </tr>
        </tbody>
      </table>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">02.</span> When to Choose ChatGPT Prompts
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      Choose <a href="/chatgpt" class="text-emerald-600 font-semibold hover:underline">ChatGPT</a> when your prompt requires multi-frame layouts (such as our <a href="/prompt/photography-still" class="text-emerald-600 font-semibold hover:underline">Photography Still</a> 3-panel triptych), detailed outfit layering, stylized 2D Japanese anime, or readable typography on greeting posters. ChatGPT handles long multi-sentence negative instructions exceptionally well.
    </p>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">03.</span> When to Choose Google Gemini Prompts
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      Choose <a href="/gemini" class="text-emerald-600 font-semibold hover:underline">Google Gemini</a> when you want candid photographic realism, natural warm golden-hour sunlight, quick iterative tweaks ("keep the same photo, change the background to a quiet cafe"), and effortless mobile generation.
    </p>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">04.</span> Universal Cross-Engine Prompt Template
    </h2>
    <div class="mb-6">
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Subject &amp; Outfit: [Clear description of subject A/B, exact clothing colors and fabrics].
Environment &amp; Lighting: [Setting, time of day, directional light source, atmosphere].
Camera Spec: [35mm/50mm/85mm prime lens, aperture f/1.8, natural skin pores].
Identity Preservation Rule: Keep the exact facial features and identity of the person from the uploaded reference image.
Aspect Ratio: 9:16 vertical portrait.
Negative Constraints: plastic skin, deformed hands, extra fingers, blurred eyes, generic face replacement.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">05.</span> Frequently Asked Questions (FAQ)
    </h2>
    <div class="space-y-4 mb-8">
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">Can I use the same PromptsOne prompt in both ChatGPT and Gemini?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Yes! Every prompt on PromptsOne is formatted with clean natural English plus negative constraints, and includes one-click <strong>Try in ChatGPT</strong> and <strong>Try in Gemini</strong> buttons on every detail page.</p>
      </div>
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">How do I avoid losing facial identity during multi-step edits?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Start a fresh chat with your original clean headshot instead of chaining five edits in a row, and follow our <a href="/blog/keep-exact-same-face-chatgpt-gemini-ai-images" class="text-emerald-600 font-semibold hover:underline">Exact Same Face Guide</a>.</p>
      </div>
    </div>
    `
  },
  {
    slug: 'negative-prompts-cheatsheet-fix-ai-hands-eyes-faces',
    title: 'Ultimate Negative Prompts Cheatsheet: Fix AI Hands, Eyes & Blurry Faces',
    seoTitle: 'Negative Prompts Cheatsheet: Fix Hands & Eyes | PromptsOne',
    seoDesc: 'Stop warped fingers, crossed eyes, and plastic skin in AI images. Copy our categorized negative prompt blocks for portraits, 2D anime, jewelry, and product photography.',
    seoKeywords: 'negative prompts cheatsheet, fix ai hands prompt, ai image distortion fix, chatgpt negative prompt examples, midjourney --no parameters, promptsone cheatsheet',
    author: 'PromptsOne Editorial',
    category: 'Cheatsheet',
    readingTime: '5 min read',
    status: 'published',
    featuredImage: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80',
    summary: 'Eliminate the most common AI generation glitches—extra fingers, asymmetric eyes, synthetic skin gloss, and unwanted 3D rendering—using tested copy-paste negative exclusion blocks.',
    contentHTML: `
    <p class="lead text-base sm:text-lg text-slate-700 leading-relaxed font-normal mb-6">
      Nothing ruins a breathtaking AI portrait faster than six-fingered hands, mismatched pupils, waxy plastic skin, or stray gibberish text floating in the corner. Positive prompts tell an AI model <em>what to build</em>; <strong>negative prompts</strong> act as guardrails telling the model <em>what artifacts to suppress</em>.
    </p>

    <p class="text-slate-700 leading-relaxed mb-6">
      Every blueprint on <a href="/" class="text-emerald-600 font-semibold hover:underline">PromptsOne</a> pairs a carefully tested main prompt with an optimized negative exclusion block. Below is our master negative prompt cheatsheet organized by creative category.
    </p>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">01.</span> Universal Photorealistic Portrait Guardrails
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      Use this block on any <a href="/boys-prompts" class="text-emerald-600 font-semibold hover:underline">Boys</a>, <a href="/girls-prompts" class="text-emerald-600 font-semibold hover:underline">Girls</a>, or <a href="/couple-prompts" class="text-emerald-600 font-semibold hover:underline">Couple Portrait</a> to preserve natural pores and clean limb anatomy.
    </p>

    <div class="mb-6">
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Negative Prompt: deformed hands, extra fingers, fused fingers, mutated limbs, extra arms, asymmetric eyes, divergent gaze, plastic airbrushed skin, wax figure gloss, oversaturated highlights, uncanny valley, swapped face, generic face replacement, blurry eyes, text, watermark, logo, signature, cropped head.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">02.</span> Pure 2D Anime &amp; Traditional Art Guardrails
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      When working in <a href="/anime" class="text-emerald-600 font-semibold hover:underline">2D Anime</a>, Watercolor, or Charcoal styles, models often drift toward 3D video game renders unless you explicitly exclude 3D textures.
    </p>

    <div class="mb-6">
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Negative Prompt: 3D render, CGI, Blender, Unreal Engine, photorealistic skin pores, oily sheen, plastic doll texture, digital airbrushing, western comic shading, muddy gradients, blurry outlines, distorted hands, extra limbs.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">03.</span> Bridal Jewelry &amp; Saree Drape Guardrails
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      Intricate ornaments like jhumkas, nose rings, and zari borders require dedicated negative cues so details never melt together.
    </p>

    <div class="mb-6">
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Negative Prompt: cheap costume jewelry, neon yellow plastic gold, distorted nose ring, duplicate earrings, mismatched jhumkas, synthetic glitter blur, western wedding gown, skin whitening filter, tangled saree pallu, extra fingers.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">04.</span> How to Use Negative Prompts in ChatGPT &amp; Gemini
    </h2>
    <p class="text-slate-700 leading-relaxed mb-4">
      Unlike Stable Diffusion or Midjourney (<code>--no</code>), conversational models like ChatGPT and Gemini interpret natural exclusions placed cleanly after a labeled <code>Negative Prompt:</code> or <code>Avoid:</code> line. That is exactly how PromptsOne's <strong>Copy Full Prompt + Negative</strong> button formats every prompt automatically.
    </p>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">05.</span> Frequently Asked Questions (FAQ)
    </h2>
    <div class="space-y-4 mb-8">
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">Can adding too many negative keywords hurt my image?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Yes—stick to 8–15 focused exclusions targeting anatomy, medium drift, and lighting errors rather than pasting 100-word lists that confuse attention weights.</p>
      </div>
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">Does PromptsOne automatically include negative prompts?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Yes! Click <strong>Copy Full Prompt + Negative</strong> on any prompt page to copy the prompt, negative constraints, and identity rule in one click.</p>
      </div>
    </div>
    `
  },
  {
    slug: 'cinematic-lighting-camera-lens-keywords-ai-photography',
    title: 'Cinematic Lighting & Camera Lens Keywords for Realistic AI Photography',
    seoTitle: 'Cinematic Lighting & Lens Keywords for AI Photos | PromptsOne',
    seoDesc: 'Master realistic AI photography with exact camera lens and lighting keywords. Learn 35mm vs 85mm focal lengths, f/1.4 bokeh, rim lighting, and golden-hour prompts.',
    seoKeywords: 'ai photography lighting keywords, camera lens ai prompts, 85mm f1.4 prompt, chiaroscuro rim light ai, golden hour prompt keywords, promptsone guide',
    author: 'PromptsOne Editorial',
    category: 'Guides',
    readingTime: '7 min read',
    status: 'published',
    featuredImage: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1200&q=80',
    summary: 'Stop getting flat, amateur-looking AI renders. Learn how cinematographers and prompt engineers use focal lengths, apertures, and directional lighting physics to achieve true DSLR realism.',
    contentHTML: `
    <p class="lead text-base sm:text-lg text-slate-700 leading-relaxed font-normal mb-6">
      Why do some AI portraits look like flat smartphone snapshots while others look like they were captured by a magazine photographer on a Leica or Canon RF prime lens? The difference almost always comes down to two technical prompt blocks: <strong>optical lens geometry</strong> and <strong>directional lighting physics</strong>.
    </p>

    <p class="text-slate-700 leading-relaxed mb-6">
      Instead of typing vague hype words like "4k 8k masterpiece ultra hd", feeding real photographic parameters guides ChatGPT, Google Gemini, and Midjourney toward believable depth, authentic shadows, and natural color roll-off.
    </p>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">01.</span> Essential Camera Focal Lengths &amp; When to Use Them
    </h2>
    <ul class="space-y-3 text-slate-700 mb-6 list-disc pl-5">
      <li><strong>24mm Wide Angle:</strong> Expands architectural environments, towering neon streets, or dramatic full-body street perspective.</li>
      <li><strong>35mm Documentary Standard:</strong> Ideal for <a href="/couple-prompts" class="text-emerald-600 font-semibold hover:underline">Couple Street Style Prompts</a>—captures both subjects and atmospheric cafe/city surroundings naturally.</li>
      <li><strong>50mm Classic Natural:</strong> Matches human eye perspective with gentle background separation for waist-up portraits and festival outfits.</li>
      <li><strong>85mm f/1.4 Portrait Prime:</strong> Compresses backgrounds into creamy bokeh and flatters facial symmetry—the gold standard for close-up bridal, studio, and DP portraits.</li>
    </ul>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">02.</span> High-Impact Directional Lighting Keywords
    </h2>
    <div class="overflow-x-auto my-6">
      <table class="w-full text-xs sm:text-sm text-left border border-slate-200 rounded-xl overflow-hidden">
        <thead class="bg-slate-100 font-bold text-slate-700 border-b border-slate-200">
          <tr>
            <th class="p-3">Lighting Keyword</th>
            <th class="p-3">Visual Effect Created</th>
            <th class="p-3">Best Use Case</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100 text-slate-600">
          <tr>
            <td class="p-3 font-bold text-slate-900">Golden-Hour Rim Light</td>
            <td class="p-3">Warm amber halo tracing hair, shoulders, and jewelry edges</td>
            <td class="p-3">Sunset couples, South Indian bridal portraits</td>
          </tr>
          <tr>
            <td class="p-3 font-bold text-slate-900">Chiaroscuro Low-Key</td>
            <td class="p-3">High contrast between dramatic shadow half-face and bright key light</td>
            <td class="p-3">Editorial studio headshots, moody men's portraits</td>
          </tr>
          <tr>
            <td class="p-3 font-bold text-slate-900">Diffused Window Light</td>
            <td class="p-3">Soft wrap-around highlights with gentle shadows</td>
            <td class="p-3">Airy minimalist solo portraits, cafe scenes</td>
          </tr>
          <tr>
            <td class="p-3 font-bold text-slate-900">Volumetric Sunbeams / Mist</td>
            <td class="p-3">Visible light rays cutting through morning fog or temple incense</td>
            <td class="p-3">Festival scenes, moody outdoor storytelling</td>
          </tr>
        </tbody>
      </table>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">03.</span> Ready-to-Use DSLR Cinematography Prompt Block
    </h2>
    <div class="mb-6">
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Shot on 85mm f/1.4 portrait prime lens, shallow depth of field with creamy optical bokeh. Directional golden-hour rim light sculpting hair edges and cheekbones, balanced soft fill light preserving natural skin pores and crisp iris catchlights. Color-graded with subtle 35mm film warmth and rich shadow roll-off.
Identity Rule: Keep the exact facial features and identity of the person from the uploaded reference image.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">04.</span> Frequently Asked Questions (FAQ)
    </h2>
    <div class="space-y-4 mb-8">
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">Should I stop writing "8k ultra realistic" in prompts?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Yes. Modern models respond far better to real optical terms like <em>"85mm lens, f/1.8, natural skin pores, directional lighting"</em> than generic resolution buzzwords.</p>
      </div>
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">Where can I test prompts already tuned with these lighting cues?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Explore our <a href="/featured" class="text-emerald-600 font-semibold hover:underline">Featured Editor Picks</a> or <a href="/categories" class="text-emerald-600 font-semibold hover:underline">All Prompt Categories</a>.</p>
      </div>
    </div>
    `
  },
  {
    slug: 'ai-linkedin-corporate-headshot-prompts-from-selfie',
    title: 'How to Create Studio-Quality LinkedIn Headshots from a Selfie Using AI Prompts',
    seoTitle: 'AI LinkedIn Corporate Headshot Prompts from Selfie | PromptsOne',
    seoDesc: 'Turn a casual phone selfie into a crisp studio LinkedIn corporate headshot using ChatGPT and Gemini. Copy professional blazer, softbox lighting, and facial identity prompts.',
    seoKeywords: 'ai linkedin headshot prompt, corporate portrait ai prompt, professional photo from selfie chatgpt, business headshot gemini prompt, promptsone',
    author: 'PromptsOne Editorial',
    category: 'Tutorials',
    readingTime: '5 min read',
    status: 'published',
    featuredImage: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=1200&q=80',
    summary: 'Save money on expensive studio sessions. Learn how to transform a well-lit phone selfie into a natural, trustworthy corporate LinkedIn headshot using ChatGPT or Google Gemini.',
    contentHTML: `
    <p class="lead text-base sm:text-lg text-slate-700 leading-relaxed font-normal mb-6">
      Updating your LinkedIn, resume, or company team bio no longer requires booking a costly photography studio. With ChatGPT (GPT-4o) or Google Gemini, a clean front-facing phone selfie can be transformed into an authentic corporate portrait in under sixty seconds—provided you avoid the "waxy AI avatar" trap.
    </p>

    <p class="text-slate-700 leading-relaxed mb-6">
      The biggest mistake job seekers make with corporate AI headshots is letting the model alter their facial shape or turn their smile artificial. Follow these two studio-tested prompts alongside our <a href="/blog/keep-exact-same-face-chatgpt-gemini-ai-images" class="text-emerald-600 font-semibold hover:underline">Same-Face Identity Guide</a> for believable executive results.
    </p>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">01.</span> Classic Charcoal Blazer Studio Headshot
    </h2>
    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 1: Neutral Softbox Corporate Portrait</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">1:1 Square / 4:5</span>
      </div>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Natural corporate headshot portrait from the chest up, looking directly into the camera with a warm, approachable confident smile.
Attire: Tailored charcoal-navy wool blazer over a crisp light-blue or ivory collared dress shirt, subtle realistic fabric weave, clean collar alignment.
Studio Setup: Neutral warm light-grey seamless studio backdrop with gentle subtle vignette. Balanced dual-softbox key lighting creating clean catchlights in eyes and soft shadows along the jawline.
Camera: Shot on 85mm portrait lens at f/2.8, sharp eye focus, authentic human skin texture with subtle pores and natural hair strands.
Identity Rule: Strictly keep the exact facial features, eye shape, nose, jawline, glasses (if any), and identity of the person from the uploaded reference selfie without beautifying filters or face replacement.
Aspect Ratio: 1:1 square profile portrait.
Negative Constraints: heavy airbrushing, plastic skin, unnatural white teeth glow, stiff robotic posture, asymmetric eyes, crooked collar, cartoon render.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">02.</span> Modern Glass-Office Environmental Headshot (Tech &amp; Startup Style)
    </h2>
    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 2: Smart-Casual Bright Office Background</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">4:5 Portrait</span>
      </div>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Candid editorial corporate portrait of a founder or specialist standing in a sunlit modern glass office with blurred greenery and minimalist wooden accents in the background.
Attire: Smart-casual slate-grey knit blazer layered over a clean crew-neck knit top or crisp open-collar oxford shirt.
Camera: 85mm f/1.8 lens, soft natural daylight from side windows, bright creamy background bokeh, true-to-life skin undertones.
Identity Rule: Retain the exact facial features, expression, and natural likeness from the uploaded reference photo.
Aspect Ratio: 4:5 portrait.
Negative Constraints: overly polished stock-photo look, plastic sheen, deformed shoulders, blurry eyes, artificial glow.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">03.</span> Frequently Asked Questions (FAQ)
    </h2>
    <div class="space-y-4 mb-8">
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">What selfie gives the most realistic LinkedIn headshot?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Stand facing a bright window indoors (no direct harsh noon sun), hold the phone at eye level, and keep a relaxed expression before uploading to ChatGPT or Gemini.</p>
      </div>
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">Will recruiters know it was edited with AI?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Always reject outputs that smooth your pores or change your facial contours. Using f/2.8 lens cues and <em>"natural skin texture"</em> keeps your headshot indistinguishable from a real studio photo.</p>
      </div>
    </div>
    `
  },
  {
    slug: 'vintage-polaroid-retro-film-ai-photo-prompts',
    title: 'Vintage Polaroid, 90s Retro Film & Kodak Portra 400 AI Photo Prompts',
    seoTitle: 'Vintage Polaroid & 90s Retro Film AI Prompts | PromptsOne',
    seoDesc: 'Recreate nostalgic 90s Polaroid snapshots and Kodak Portra 400 analog photography with ChatGPT and Gemini. Copy prompts with authentic film grain, warm flash, and halation.',
    seoKeywords: 'vintage polaroid ai prompt, 90s retro film ai photo, kodak portra 400 prompt, disposable camera ai prompt, nostalgic couple ai photography, promptsone',
    author: 'PromptsOne Editorial',
    category: 'Tutorials',
    readingTime: '6 min read',
    status: 'published',
    featuredImage: 'https://images.unsplash.com/photo-1526045612212-70caf35c14df?auto=format&fit=crop&w=1200&q=80',
    summary: 'Escape sterile digital clarity with nostalgic 90s film aesthetics. Learn how to prompt authentic analog grain, warm disposable-camera flash falloff, and Kodak Portra 400 color science.',
    contentHTML: `
    <p class="lead text-base sm:text-lg text-slate-700 leading-relaxed font-normal mb-6">
      While hyper-sharp digital portraits look impressive, some of the most viral aesthetics on Pinterest and Instagram right now lean heavily into <strong>90s analog film nostalgia</strong>—soft organic grain, warm Kodak Portra 400 skin tones, subtle disposable-camera flash falloff, and candid unposed energy.
    </p>

    <p class="text-slate-700 leading-relaxed mb-6">
      If you simply type "vintage photo" into an AI generator, it often slaps a fake sepia filter over a modern digital render. To synthesize real analog optics, prompt for emulsion behavior, shutter blur, and period-accurate textures. Browse more styles in <a href="/collections" class="text-emerald-600 font-semibold hover:underline">PromptsOne Collections</a> or copy these retro templates.
    </p>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">01.</span> Late-90s Disposable Camera Flash Diner Candid
    </h2>
    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 1: Retro Direct-Flash Nostalgia Candid</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">4:5 Portrait</span>
      </div>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Authentic late-1990s 35mm disposable camera snapshot of a young couple seated across a cozy retro wooden cafe booth at night, sharing iced coffee and smiling candidly mid-conversation.
Film Aesthetics: Shot with direct on-camera xenon flash creating crisp bright highlights on foreground subjects and gentle warm amber shadow falloff behind them. Visible organic 35mm ISO 800 film grain, subtle reddish-amber halation around glowing neon diner lights, slightly soft vintage plastic lens vignette, genuine candid film color tones.
Identity Rule: Strictly preserve the exact facial features and identity of both people from the uploaded reference photos.
Aspect Ratio: 4:5 vertical frame.
Negative Constraints: fake white polaroid border frame, sepia monochrome filter, modern crisp HDR clarity, digital airbrushing, distorted hands.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">02.</span> Golden Coast Kodak Portra 400 Analog Portrait
    </h2>
    <div class="mb-6">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-base font-bold text-slate-900">Prompt 2: Warm Analog Daylight Portra 400 Frame</h3>
        <span class="text-xs bg-emerald-50 text-emerald-700 font-mono px-2 py-0.5 rounded font-bold">9:16 Vertical</span>
      </div>
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Nostalgic medium-format 120 film photograph captured on Kodak Portra 400 film stock along a breezy coastal boardwalk at late afternoon. Wearing relaxed vintage linen clothing and classic retro sunglasses pushed up onto the head.
Color &amp; Texture: Iconic Portra 400 color palette with creamy warm skin tones, desaturated pastel teal ocean shadows, delicate golden-hour sun glow, organic film grain, zero artificial sharpness.
Identity Rule: Keep the exact facial geometry, expression, and identity from the uploaded reference image.
Aspect Ratio: 9:16 vertical ratio.
Negative Constraints: modern smartphone HDR, teal-and-orange digital LUT, over-sharpened edges, distorted facial features.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">03.</span> Frequently Asked Questions (FAQ)
    </h2>
    <div class="space-y-4 mb-8">
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">Why specify film stocks like Kodak Portra 400 or Cinestill 800T?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">AI vision models were trained on millions of tagged photographs from specific analog stocks. Naming the stock immediately unlocks authentic color curves and shadow warmth.</p>
      </div>
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">Can I combine retro film with Couple Street Photography?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Yes! Take any prompt from our <a href="/couple-prompts" class="text-emerald-600 font-semibold hover:underline">Couple Prompts Category</a> and swap the camera section with Kodak Portra 400 analog cues.</p>
      </div>
    </div>
    `
  },
  {
    slug: 'how-to-write-viral-chatgpt-prompts-instagram-captions-hooks',
    title: 'How to Write ChatGPT Prompts for Viral Instagram Hooks, Scripts & Captions',
    seoTitle: 'ChatGPT Prompts for Instagram Hooks & Scripts | PromptsOne',
    seoDesc: 'Stop staring at a blank screen. Copy proven ChatGPT prompt frameworks for viral 3-second Reels hooks, retention video scripts, engagement captions, and niche hashtag strategies.',
    seoKeywords: 'chatgpt prompts for instagram hooks, viral reel script prompts, instagram caption ai generator, social media copywriting prompts, promptsone blog',
    author: 'PromptsOne Editorial',
    category: 'Prompting',
    readingTime: '6 min read',
    status: 'published',
    featuredImage: 'https://images.unsplash.com/photo-1611162616305-c69b3fa7fbe0?auto=format&fit=crop&w=1200&q=80',
    summary: 'Pair your viral AI visuals with scroll-stopping copy. Copy our tested ChatGPT prompt templates for 3-second curiosity hooks, 30-second retention scripts, and high-save captions.',
    contentHTML: `
    <p class="lead text-base sm:text-lg text-slate-700 leading-relaxed font-normal mb-6">
      Generating jaw-dropping AI portraits or 9:16 artwork on <a href="/" class="text-emerald-600 font-semibold hover:underline">PromptsOne</a> is only half the equation for Instagram Reels growth. To convert impressions into saves, shares, and followers, you need an irresistible 3-second opening hook, tight pacing, and a caption that sparks comments.
    </p>

    <p class="text-slate-700 leading-relaxed mb-6">
      Rather than asking ChatGPT to *"write a viral Instagram caption"* (which yields cliché emojis), use structured persona-and-constraint prompts like the three templates below.
    </p>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">01.</span> The 3-Second Curiosity Hook Generator
    </h2>
    <div class="mb-6">
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Act as a senior Instagram Reels growth strategist. Generate 8 scroll-stopping opening hooks for a 20-second Reel about [Insert Topic, e.g., Turning regular selfies into 2D Anime art with ChatGPT].
Target Audience: [e.g., Digital creators and beginners wanting free AI photo tricks].
Rules:
1. Each hook must be 8 words or fewer so it reads instantly on screen.
2. Mix 3 formats: Contrarian ("Stop doing X"), Curiosity Gap ("The hidden prompt nobody uses"), and Direct Result ("How I made this in 10 seconds").
3. Pair each hook with a suggested visual action for the first 2 seconds.
4. Zero cringe clichés like "Hey guys" or "Wait till the end".</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">02.</span> High-Retention 30-Second Script Framework
    </h2>
    <div class="mb-6">
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Write a tightly paced 30-second spoken script (~70 words total) for an Instagram Reel demonstrating [Insert Topic].
Structure cleanly into 4 beats:
- 0–3s (Hook): Bold claim + immediate visual proof.
- 3–12s (Problem): Why standard prompts fail (1 short relatable sentence).
- 12–24s (Solution): 3 actionable steps viewers can screenshot or save.
- 24–30s (Looping CTA): Natural comment trigger ("Comment PROMPT to try this") that loops back smoothly into the opening sentence.
Tone: Direct, helpful, zero fluff.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">03.</span> Save-Worthy Mini-Guide Caption &amp; Clean Hashtags
    </h2>
    <div class="mb-6">
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap"><code>Write an Instagram caption for a Reel showcasing [Insert Prompt Style / Result].
Format:
1. Line 1 (Preview Hook): Under 65 characters so it reads cleanly before "...more".
2. Body: A 3-bullet mini checklist explaining how to replicate the style.
3. Call to Save: Practical reason to bookmark the post for later.
4. Hashtags: Strictly 5 focused tags (2 broad niche + 3 specific style tags). No bloated 30-tag blocks.</code></div>
    </div>

    <h2 class="text-xl sm:text-2xl font-bold text-slate-900 mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
      <span class="text-emerald-600">04.</span> Frequently Asked Questions (FAQ)
    </h2>
    <div class="space-y-4 mb-8">
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">How do I match visuals with these scripts?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Follow our <a href="/blog/viral-9-16-vertical-ai-prompts-instagram-reels-shorts" class="text-emerald-600 font-semibold hover:underline">Viral 9:16 Vertical AI Prompts Guide</a> to create mobile-optimized backdrops and character stills.</p>
      </div>
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
        <h3 class="font-bold text-sm text-slate-900 mb-1">Why limit Instagram captions to 5 targeted hashtags?</h3>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Instagram's modern topic classifier relies heavily on caption keywords and on-screen text rather than spammy 30-hashtag lists; 3–5 accurate tags keep your caption clean and focused.</p>
      </div>
    </div>
    `
  }
];

async function addBlogs() {
  console.log(`Starting insertion of ${blogs.length} new unique SEO blogs into Firestore...`);
  const baseTime = Date.now();

  for (let i = 0; i < blogs.length; i++) {
    const b = blogs[i];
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

    console.log(`✅ [${i + 1}/10] Saved to Firestore: ${b.title}`);
  }
  console.log('🎉 All 10 unique SEO blogs successfully inserted into Firestore!');
  process.exit(0);
}

addBlogs().catch(err => {
  console.error('❌ Failed to insert blogs:', err);
  process.exit(1);
});
