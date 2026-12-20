// Checkout: the order is created on the server, the gateway window opens, and the server verifies the payment with
// the gateway before any licence is issued. The browser result alone never counts as payment.
'use strict';
document.addEventListener('DOMContentLoaded', async () => {
  const { api, me, el, msg, term, go, loadScript, config } = window.GX;
  const box = document.getElementById('msg'), form = document.getElementById('checkout-form');
  const cu = await me();
  if (!cu) return go('login.html?next=checkout.html');
  let p;
  try { p = await api('/shop/product'); } catch (e) { return msg(box, e.message); }
  document.getElementById('who').textContent = `${cu.name} · ${cu.email}`;
  if (!p.available || !p.price) { msg(box, 'This product is not available for purchase right now.', 'info'); form.hidden = true; return; }
  document.getElementById('summary').replaceChildren(
    el('dt', { text: 'Product' }), el('dd', { text: p.name }),
    el('dt', { text: 'Licence' }), el('dd', { text: `Lifetime · 1 computer at a time · ${p.licence.offlineDays} days offline` }),
    el('dt', { text: 'Product updates' }), el('dd', { text: term(p.updatesMonths) }),
    el('dt', { text: 'Technical support' }), el('dd', { text: term(p.supportMonths) }),
    el('dt', { text: 'Total' }), el('dd', {}, el('b', { text: p.price.display }), p.priceNote ? el('span', { class: 'muted', text: ' · ' + p.priceNote }) : null));
  const gws = document.getElementById('gateways');
  gws.replaceChildren(...p.gateways.map((g, i) => el('label', { class: 'radio' }, el('input', { type: 'radio', name: 'gateway', value: g.id, ...(i === 0 ? { checked: '' } : {}) }), el('span', {}, el('b', { text: g.label }), el('br'), el('span', { class: 'muted', text: 'UPI, cards, net banking and wallets (as offered by the gateway)' })))));
  if (p.paymentMode === 'test') msg(document.getElementById('mode'), 'TEST MODE — the gateway sandbox is used and no real money is charged.', 'info');
  form.phone.value = cu.phone || '';
  form.hidden = false;
  const newKey = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + String(Math.random())).replace(/[^A-Za-z0-9]/g, '').padEnd(16, '0');
  let idem = newKey();   // one key per payment attempt: a double click never creates two orders
  const done = (orderId) => go('success.html?order=' + encodeURIComponent(orderId));

  form.addEventListener('submit', async (e) => {
    e.preventDefault(); msg(box, '');
    const btn = form.querySelector('button[type=submit]'); btn.disabled = true; btn.textContent = 'Starting secure payment…';
    try {
      const gateway = form.gateway.value;
      const o = await api('/shop/checkout', { method: 'POST', body: { gateway, idempotencyKey: idem, phone: form.phone.value, acceptTerms: form.terms.checked } });
      const c = o.checkout;
      if (c.gateway === 'razorpay') {
        if (!window.Razorpay) await loadScript(config.razorpayScript);
        const rzp = new window.Razorpay({
          key: config.razorpayKeyId || c.keyId, amount: c.amount, currency: c.currency, name: c.name, description: c.description, order_id: c.orderId, prefill: c.prefill, theme: { color: '#7c3aed' },
          handler: async (r) => { msg(box, 'Payment received. Confirming with Razorpay…', 'info'); try { await api(`/shop/orders/${o.orderId}/verify`, { method: 'POST', body: r }); } catch { /* the success page keeps checking */ } done(o.orderId); },
          modal: { ondismiss: async () => { try { await api(`/shop/orders/${o.orderId}/verify`, { method: 'POST', body: {} }).then(v => { if (v.status === 'paid') done(o.orderId); }); await api(`/shop/orders/${o.orderId}/cancel`, { method: 'POST', body: {} }); } catch { } msg(box, 'Payment window closed. No money was taken for this attempt. You can try again.', 'info'); idem = newKey(); btn.disabled = false; btn.textContent = 'Pay securely'; } },
        });
        rzp.on('payment.failed', (r) => msg(box, `Payment failed: ${(r && r.error && r.error.description) || 'declined'}. You can try again.`));
        rzp.open();
      } else if (c.gateway === 'cashfree') {
        if (!window.Cashfree) await loadScript(config.cashfreeScript);
        const cf = window.Cashfree({ mode: c.mode });
        const r = await cf.checkout({ paymentSessionId: c.paymentSessionId, redirectTarget: '_modal' });
        if (r && r.error) { await api(`/shop/orders/${o.orderId}/verify`, { method: 'POST', body: {} }).catch(() => {}); msg(box, `Payment not completed: ${r.error.message || 'cancelled'}. You can try again.`); idem = newKey(); btn.disabled = false; btn.textContent = 'Pay securely'; return; }
        done(o.orderId);   // the success page asks the server, which asks Cashfree
      }
    } catch (err) { msg(box, err.message); if (err.code === 'duplicate_request') idem = newKey(); btn.disabled = false; btn.textContent = 'Pay securely'; }
  });
});
