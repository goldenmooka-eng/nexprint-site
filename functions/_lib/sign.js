// HMAC link signing so only Nex Print (via the Stripe order) can open uploaded artwork.
const enc = new TextEncoder();
async function key(secret) {
  return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
}
export async function sign(secret, value) {
  const sig = await crypto.subtle.sign('HMAC', await key(secret), enc.encode(value));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
export async function verify(secret, value, sig) {
  const good = await sign(secret, value);
  if (!sig || sig.length !== good.length) return false;
  let diff = 0;
  for (let i = 0; i < good.length; i++) diff |= good.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0;
}
