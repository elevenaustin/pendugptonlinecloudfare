// Order result: asks the server (which asks the gateway) until the payment is confirmed, then shows the licence.
'use strict';
document.addEventListener('DOMContentLoaded', async () => {
  const { api, me, el, msg, date, term, param, go } = window.GX, box = document.getElementById('msg'), out = document.getElementById('result');
  const id = param('order'); if (!id) return msg(box, 'No order was given.');
  if (!(await me())) return go('login.html?next=' + encodeURIComponent('success.html?order=' + id));
  msg(box, 'Confirming your payment with the payment gateway…', 'info');
  let status = 'pending';
  for (let i = 0; i < 30 && status === 'pending'; i++) {
    try { status = (await api(`/shop/orders/${id}/verify`, { method: 'POST', body: {} })).status; }
    catch (e) { if (e.status === 404) return msg(box, 'Order not found in your account.'); }
    if (status === 'pending') await new Promise(r => setTimeout(r, i < 5 ? 2000 : 5000));
  }
  let d; try { d = await api(`/shop/orders/${id}`); } catch (e) { return msg(box, e.message); }
  const o = d.order;
  if (o.status === 'paid' && d.licence) {
    msg(box, 'Payment confirmed. Thank you for your purchase!', 'ok');
    out.replaceChildren(
      el('h2', { text: 'Your lifetime licence key' }),
      el('div', { class: 'key', id: 'licence-key', text: d.licence.key || '(available in your account)' }),
      el('div', { class: 'cta-row' }, el('button', { class: 'btn small', type: 'button', onclick: async (e) => { try { await navigator.clipboard.writeText(d.licence.key); e.target.textContent = 'Copied'; } catch { } } }, 'Copy key'), el('a', { class: 'btn ghost small', href: 'account/' }, 'Download & account'), el('a', { class: 'btn ghost small', href: 'install.html' }, 'Installation guide')),
      el('p', { class: 'muted', text: 'The key was also sent to your e-mail. Keep it private and never paste it into an AI chat.' }),
      el('h3', { text: 'Next steps' }),
      el('ol', {}, el('li', {}, 'Download the product from ', el('a', { href: 'account/' }, 'your account'), ' and unzip it to C:\\GrowthX\\'), el('li', { text: 'Double-click INSTALL-WINDOWS.cmd' }),
        el('li', {}, 'Activate: ', el('code', { text: `node growthx\\tools\\growthx.mjs licence activate --key ${d.licence.key || 'YOUR-KEY'}` })), el('li', { text: 'Open the folder in Claude Code and type: setup' })),
      el('dl', { class: 'kv' }, el('dt', { text: 'Order' }), el('dd', { text: o.orderNumber }), el('dt', { text: 'Amount' }), el('dd', { text: o.amount.display }), el('dt', { text: 'Paid on' }), el('dd', { text: date(o.paidAt) }),
        el('dt', { text: 'Updates' }), el('dd', { text: term(o.updatesMonths, o.updatesUntil) }), el('dt', { text: 'Support' }), el('dd', { text: term(o.supportMonths, o.supportUntil) })));
  } else if (o.status === 'pending' || o.status === 'created') {
    msg(box, 'Your payment is still being confirmed by the gateway. This page does not need to stay open: the licence appears in your account and by e-mail as soon as the payment is confirmed.', 'info');
    out.replaceChildren(el('a', { class: 'btn', href: 'account/' }, 'Go to my account'));
  } else if (o.status === 'review') {
    msg(box, 'Your payment needs a manual check by our team (for example, the paid amount did not match). We will contact you; no action is needed now.', 'info');
  } else {
    msg(box, `This payment was not completed (${o.statusReason || o.status}). No licence was issued and no money was taken for a failed attempt.`);
    out.replaceChildren(el('a', { class: 'btn', href: 'checkout.html' }, 'Try again'));
  }
});
