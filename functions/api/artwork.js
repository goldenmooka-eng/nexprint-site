// GET /api/artwork?key=...&sig=...  (link stored on the Stripe order)
import { verify } from '../_lib/sign.js';

export async function onRequestGet({ request, env }) {
  const u = new URL(request.url);
  const key = u.searchParams.get('key') || '', sig = u.searchParams.get('sig') || '';
  if (!key.startsWith('orders/') || !(await verify(env.FILE_LINK_SECRET || env.STRIPE_SECRET_KEY, key, sig))) {
    return new Response('Link not valid', { status: 403 });
  }
  const obj = env.ARTWORK && (await env.ARTWORK.get(key));
  if (!obj) return new Response('File not found', { status: 404 });
  const name = key.split('/').pop();
  return new Response(obj.body, {
    headers: {
      'content-type': obj.httpMetadata?.contentType || 'application/octet-stream',
      'content-disposition': `attachment; filename="${name}"`,
      'cache-control': 'private, no-store',
    },
  });
}
