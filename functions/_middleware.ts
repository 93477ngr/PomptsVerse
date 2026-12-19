import { CFContext, SITE_ORIGIN } from '../cf-helpers/firestore';

const LEGACY_REDIRECTS: Record<string, string> = {
  '/couple-vibes': '/couple-prompts',
  '/couples': '/couple-prompts',
  '/couple': '/couple-prompts',
  '/boys': '/boys-prompts',
  '/boysprompts': '/boys-prompts',
  '/girls': '/girls-prompts',
  '/girlsprompts': '/girls-prompts',
  '/treding': '/trending',
  '/prompt/golden-shadow': '/prompt/boys-attitude-solo',
  '/prompt/rainy-romance': '/prompt/rainy-romance-couple'
};

export async function onRequest(context: CFContext): Promise<Response> {
  const url = new URL(context.request.url);
  const { pathname, search, hostname } = url;

  // Bypass static asset files immediately
  if (
    pathname.startsWith('/assets/') ||
    /\.(?:js|css|png|jpg|jpeg|webp|svg|ico|txt|xml|json|woff2?|map)$/i.test(pathname)
  ) {
    return context.next();
  }

  const lowerPath = pathname.toLowerCase();

  // 1. Enforce non-www HTTPS canonical domain (except pages.dev preview domains)
  if (hostname === 'www.promptsone.com') {
    const cleanPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
    return Response.redirect(`${SITE_ORIGIN}${cleanPath}${search}`, 301);
  }

  // 2. Strip trailing slashes on non-root paths
  if (pathname !== '/' && pathname.endsWith('/')) {
    const cleanPath = pathname.replace(/\/+$/, '') || '/';
    return Response.redirect(`${url.origin}${cleanPath}${search}`, 301);
  }

  // 3. Enforce single-hop 301 redirects for legacy/misspelled slugs
  if (LEGACY_REDIRECTS[lowerPath]) {
    return Response.redirect(`${url.origin}${LEGACY_REDIRECTS[lowerPath]}${search}`, 301);
  }
  if (lowerPath.startsWith('/couple-vibes/')) {
    return Response.redirect(`${url.origin}/couple-prompts${search}`, 301);
  }
  if (lowerPath.startsWith('/treding/')) {
    return Response.redirect(`${url.origin}/trending${search}`, 301);
  }

  return context.next();
}
