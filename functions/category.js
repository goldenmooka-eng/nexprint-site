// Old site links: /category?mainCat=business-cards  ->  /#cat-business-cards
const CATS = ['business-cards', 'print-products1', 'large-format', 'stationery-1', 'promotional-1', 'labels-packaging', 'apparel-1', 'graphic-design'];
export function onRequest({ request }) {
  const u = new URL(request.url), c = u.searchParams.get('mainCat');
  return Response.redirect(`${u.origin}/${CATS.includes(c) ? '#cat-' + c : '#services'}`, 301);
}
