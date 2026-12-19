import { CFContext } from '../../cf-helpers/firestore';

export async function onRequest(context: CFContext): Promise<Response> {
  const url = new URL(context.request.url);
  const rawSlug = Array.isArray(context.params.slug)
    ? context.params.slug[0]
    : context.params.slug;
  const cleanSlug = decodeURIComponent(rawSlug || '').replace(/\/+$/, '').trim();
  const target = cleanSlug ? `/prompt/${encodeURIComponent(cleanSlug)}` : '/';
  return Response.redirect(`${url.origin}${target}${url.search}`, 301);
}
