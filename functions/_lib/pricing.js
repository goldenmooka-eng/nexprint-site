// Same rules as assets/shop.js. The server never trusts the price sent by the browser.
import SHOP from '../../shop/prices.json';
export { SHOP };

export function calc(key, qty, sel, deliveryId, artworkId) {
  const p = SHOP.products[key];
  if (!p || !p.turnaround) return null;
  const q = String(qty);
  if (!p.quantities.map(String).includes(q)) return null;
  let item = p.base[q];
  if (item == null) return null;
  const labels = [];
  for (const o of p.options) {
    const ch = o.choices.find((c) => c.id === sel[o.id]);
    if (!ch || ch.add[q] == null) return null;
    item += ch.add[q];
    labels.push(`${o.label}: ${ch.label}`);
  }
  const d = SHOP.delivery.find((x) => x.id === deliveryId);
  const a = SHOP.artwork.find((x) => x.id === artworkId);
  if (!d || d.price == null || !a || a.price == null) return null;
  const c = (v) => Math.round(v * 100);
  const sub = c(item) + c(d.price) + c(a.price);
  const tax = Math.round(sub * SHOP.tax.rate);
  return { product: p, labels, delivery: d, artwork: a, item: c(item), deliveryCents: c(d.price), artworkCents: c(a.price), tax, total: sub + tax };
}
