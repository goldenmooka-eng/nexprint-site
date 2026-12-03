// POST /api/checkout  ->  { url } of a Stripe Checkout page
// Needs: STRIPE_SECRET_KEY, FILE_LINK_SECRET (env vars) and ARTWORK (R2 bucket binding).
import { calc } from '../_lib/pricing.js';
import { sign } from '../_lib/sign.js';

const MAX_BYTES = 50 * 1024 * 1024;
const OK_TYPES = /\.(pdf|png|jpe?g|svg)$/i;
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const clip = (s, n) => String(s || '').slice(0, n);

export async function onRequestPost({ request, env }) {
  if (!env.STRIPE_SECRET_KEY) return json({ error: 'Online checkout is not switched on yet.' }, 503);
  let f;
  try { f = await request.formData(); } catch { return json({ error: 'The order could not be read.' }, 400); }

  let sel = {};
  try { sel = JSON.parse(f.get('options') || '{}'); } catch { return json({ error: 'Invalid options.' }, 400); }
  const key = f.get('product'), qty = f.get('qty'), deliveryId = f.get('delivery'), artworkId = f.get('artwork');
  const r = calc(key, qty, sel, deliveryId, artworkId);
  if (!r) return json({ error: 'This option has no online price yet. Please request a quote.' }, 400);
  if (String(r.total) !== String(f.get('expected_total'))) return json({ error: 'Prices were just updated. Please refresh the page and try again.' }, 409);

  if (f.get('terms') !== 'agreed') return json({ error: 'Please agree to the Terms of Service and Refund Policy.' }, 400);
  const name = clip(f.get('name'), 120).trim(), email = clip(f.get('email'), 200).trim();
  if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: 'Please add your name and a valid email.' }, 400);

  const origin = env.SITE_URL || new URL(request.url).origin;
  const orderId = new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-' + crypto.randomUUID().slice(0, 8);

  // artwork upload (front, and back when it is a separate file)
  let fileLink = '', backLink = '', proof = null;
  const store = async (file, label) => {
    if (file.size > MAX_BYTES) throw new Error(`The ${label} file is larger than 50 MB.`);
    if (!OK_TYPES.test(file.name)) throw new Error('Please upload a PDF, PNG, JPG or SVG file.');
    const safe = file.name.replace(/[^\w.\-]+/g, '_').slice(-80);
    const objectKey = `orders/${orderId}/${label}-${safe}`;
    await env.ARTWORK.put(objectKey, file.stream(), { httpMetadata: { contentType: file.type || 'application/octet-stream' } });
    return `${origin}/api/artwork?key=${encodeURIComponent(objectKey)}&sig=${await sign(env.FILE_LINK_SECRET || env.STRIPE_SECRET_KEY, objectKey)}`;
  };
  if (artworkId === 'upload') {
    const file = f.get('file'), back = f.get('file_back');
    if (!file || typeof file === 'string' || !file.size) return json({ error: 'Please choose your design file.' }, 400);
    try { proof = JSON.parse(f.get('proof') || 'null'); } catch { proof = null; }
    if (!proof || proof.approved !== true) return json({ error: 'Please check your proof and approve it before paying.' }, 400);
    if (!env.ARTWORK) return json({ error: 'File storage is not set up yet.' }, 503);
    try {
      fileLink = await store(file, 'front');
      if (back && typeof back !== 'string' && back.size) backLink = await store(back, 'back');
    } catch (err) { return json({ error: err.message }, 400); }
  }

  // Stripe Checkout session (form-encoded API)
  const b = new URLSearchParams();
  const add = (k, v) => b.append(k, String(v));
  add('mode', 'payment');
  add('customer_email', email);
  add('client_reference_id', orderId);
  add('success_url', `${origin}/#order-done`);
  add('cancel_url', `${origin}/#product-${r.product.pid}`);
  add('phone_number_collection[enabled]', 'true');
  let i = 0;
  const line = (label, desc, cents) => {
    add(`line_items[${i}][quantity]`, 1);
    add(`line_items[${i}][price_data][currency]`, 'cad');
    add(`line_items[${i}][price_data][unit_amount]`, cents);
    add(`line_items[${i}][price_data][product_data][name]`, label);
    if (desc) add(`line_items[${i}][price_data][product_data][description]`, desc);
    i++;
  };
  line(`${Number(qty).toLocaleString('en-CA')} × ${r.product.name}`, r.labels.join(' · '), r.item);
  if (r.artworkCents) line('Design service', 'Proof sent before printing', r.artworkCents);
  if (r.deliveryCents) line(r.delivery.label, '', r.deliveryCents);
  line('HST (13%)', '', r.tax);
  if (deliveryId === 'ship') add('shipping_address_collection[allowed_countries][0]', 'CA');

  const meta = {
    order_id: orderId, product: r.product.name, quantity: qty, options: r.labels.join(' | ').slice(0, 480),
    delivery: r.delivery.label, artwork: r.artwork.label, customer_name: name,
    phone: clip(f.get('phone'), 40), notes: clip(f.get('notes'), 480),
    artwork_file: fileLink.slice(0, 500),
    artwork_back: backLink.slice(0, 500),
    proof_approved: proof ? `yes, ${clip(proof.at, 30)}${proof.back && proof.back !== 'none' ? `, back: ${clip(proof.back, 20)}` : ''}` : '',
    proof_warnings: proof && Array.isArray(proof.warnings) && proof.warnings.length ? proof.warnings.map(w => clip(w, 160)).join(' / ').slice(0, 490) : '',
  };
  for (const [k, v] of Object.entries(meta)) {
    if (!v) continue;
    add(`metadata[${k}]`, v);
    add(`payment_intent_data[metadata][${k}]`, v);
  }
  // ready date (business days) shown to the customer and written on the invoice copy
  const ready = new Date(); let n = 0;
  while (n < r.product.turnaround) { ready.setUTCDate(ready.getUTCDate() + 1); const wd = ready.getUTCDay(); if (wd && wd !== 6) n++; }
  const readyText = `Ready about ${ready.toISOString().slice(0, 10)} (${r.product.turnaround} business days after payment and approved artwork)${deliveryId === 'ship' ? ', then shipped' : ', for pickup at Unit PH5C, 330 Hwy 7 E, Richmond Hill'}`;
  add('metadata[ready_by]', ready.toISOString().slice(0, 10));
  // written copy of the agreement (Ontario CPA s. 39): Stripe emails the invoice with these details
  add('invoice_creation[enabled]', 'true');
  add('invoice_creation[invoice_data][description]', `Order ${orderId}. ${readyText}.`.slice(0, 1500));
  add('invoice_creation[invoice_data][footer]', `Nex Print Inc., Unit PH5C, 330 Hwy 7 E, Richmond Hill, ON L4B 3P8. (905) 889-9797, info@nexprint.ca. Prices in CAD. You approved your proof before paying: we print your file as approved. Refunds or reprints are given for our printing errors as set out in our Refund Policy: ${origin}/#refund-policy . Terms of Service: ${origin}/#terms . Privacy: ${origin}/#privacy . Your rights under Ontario's Consumer Protection Act, 2002 are not affected.`.slice(0, 5000));
  add('invoice_creation[invoice_data][custom_fields][0][name]', 'Order');
  add('invoice_creation[invoice_data][custom_fields][0][value]', orderId);
  add('invoice_creation[invoice_data][custom_fields][1][name]', 'Ready by');
  add('invoice_creation[invoice_data][custom_fields][1][value]', ready.toISOString().slice(0, 10));
  add('invoice_creation[invoice_data][metadata][order_id]', orderId);
  add('custom_text[submit][message]', `By paying you agree to our Terms of Service and Refund Policy. ${readyText}.`.slice(0, 1200));
  add('payment_intent_data[description]', `${orderId} · ${qty} ${r.product.name}`);

  const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: { authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, 'content-type': 'application/x-www-form-urlencoded' },
    body: b,
  });
  const out = await res.json().catch(() => ({}));
  if (!res.ok || !out.url) {
    console.log('stripe error', res.status, JSON.stringify(out.error || out).slice(0, 500));
    return json({ error: 'Payment page could not be opened. Please try again in a minute.' }, 502);
  }
  return json({ url: out.url, order: orderId });
}

export const onRequest = () => json({ error: 'Use POST.' }, 405);
