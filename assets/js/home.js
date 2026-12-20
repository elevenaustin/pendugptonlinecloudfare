// Landing page: live price and availability from the API (the price is never hard-coded on the site).
'use strict';
document.addEventListener('DOMContentLoaded', async () => {
  const { api, el, term } = window.GX, box = document.getElementById('price-box');
  if (!box) return;
  try {
    const p = await api('/shop/product');
    const buy = document.querySelectorAll('[data-buy]');
    if (!p.available || !p.price) {
      box.replaceChildren(el('p', { class: 'price' }, 'Coming soon'), el('p', { class: 'muted', text: 'Sales are not open yet. Leave your e-mail through the support page and we will tell you when they open.' }));
      buy.forEach(b => { b.classList.add('disabled'); b.setAttribute('aria-disabled', 'true'); b.textContent = 'Sales open soon'; });
      return;
    }
    box.replaceChildren(
      el('p', { class: 'price' }, p.price.display, ' ', el('small', { text: 'one-time' })),
      p.priceNote ? el('p', { class: 'muted', text: p.priceNote }) : null);
    const list = document.getElementById('price-terms');
    if (list) {
      list.replaceChildren(...[
        'Lifetime licence — pay once, no subscription, no expiry date',
        'Activate on 1 computer at a time (move it with "licence deactivate")',
        `Works offline for up to ${p.licence.offlineDays} days after each online check`,
        `Product updates: ${term(p.updatesMonths)}`,
        `Technical support: ${term(p.supportMonths)}`,
        'All 49 styles, Claude Code skills and the Windows 11 installer',
      ].map(t => el('li', { text: t })));
    }
    if (p.paymentMode === 'test') box.append(el('p', { class: 'msg info', text: 'Test mode: payments use the gateway sandbox. No real money is charged.' }));
  } catch (e) {
    box.replaceChildren(el('p', { class: 'muted', text: 'The price could not be loaded right now. Please refresh the page in a moment.' }));
  }
});
