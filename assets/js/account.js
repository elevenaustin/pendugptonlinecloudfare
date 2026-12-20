// Customer account: orders, payments, licences (key, status, devices), downloads, profile. Only the signed-in
// customer's own data is ever returned by the API.
'use strict';
document.addEventListener('DOMContentLoaded', async () => {
  const { api, me, el, msg, date, dateTime, term, statusPill, go, config } = window.GX, box = document.getElementById('msg');
  const cu = await me(); if (!cu) return go('login.html?next=account/');
  document.getElementById('hello').textContent = `Hello, ${cu.name}`;
  document.getElementById('email').textContent = cu.email;
  const vbox = document.getElementById('verify-box');
  if (!cu.emailVerified) { vbox.hidden = false; vbox.querySelector('button').addEventListener('click', async (e) => { try { await api('/shop/auth/resend-verification', { method: 'POST', body: {} }); e.target.textContent = 'Sent — check your inbox'; e.target.disabled = true; } catch (err) { msg(box, err.message); } }); }
  document.getElementById('logout').addEventListener('click', async () => { try { await api('/shop/auth/logout', { method: 'POST', body: {} }); } catch { } go(''); });

  // tabs
  const tabs = [...document.querySelectorAll('[role=tab]')];
  const show = (id) => { tabs.forEach(t => t.setAttribute('aria-selected', String(t.dataset.tab === id))); document.querySelectorAll('[role=tabpanel]').forEach(p => (p.hidden = p.id !== id)); };
  tabs.forEach(t => t.addEventListener('click', () => show(t.dataset.tab)));

  // orders + licences
  let orders = [];
  try { orders = (await api('/shop/orders')).orders; } catch (e) { msg(box, e.message); }
  const lic = document.getElementById('licences'), ord = document.getElementById('orders-body');
  const paid = orders.filter(o => o.licence);
  if (!paid.length) lic.replaceChildren(el('div', { class: 'card' }, el('p', {}, 'You have no licence yet. ', el('a', { href: '../index.html#pricing' }, 'Buy GrowthX Tech AI Video Studio'), '.')));
  else {
    lic.replaceChildren();
    for (const o of paid) {
      const d = await api(`/shop/orders/${o.id}`);
      const keyBox = el('div', { class: 'key', text: d.licence.key ? d.licence.key.slice(0, 10) + '••••••-••••••-••••••' : d.licence.keyPrefix + '-…' });
      let shown = false;
      const devices = d.devices.length ? el('div', { class: 'table-wrap' }, el('table', { class: 'table' }, el('thead', {}, el('tr', {}, ...['Computer', 'Activated', 'Last online check', 'State'].map(h => el('th', { text: h })))),
        el('tbody', {}, ...d.devices.map(x => el('tr', {}, el('td', { text: `${x.device_label || 'Computer'}${x.platform ? ' · ' + x.platform : ''}${x.app_version ? ' · v' + x.app_version : ''}` }), el('td', { text: dateTime(x.activated_at) }), el('td', { text: dateTime(x.last_validated_at) }), el('td', { text: x.deactivated_at ? `released ${date(x.deactivated_at)}` : 'active' })))))) : el('p', { class: 'muted', text: 'Not activated on any computer yet.' });
      lic.append(el('div', { class: 'card' },
        el('h3', {}, 'Lifetime licence ', statusPill(d.licence.status)),
        d.licence.statusReason ? el('p', { class: 'msg info', text: `Status reason: ${d.licence.statusReason}` }) : null,
        keyBox,
        d.licence.key ? el('div', { class: 'cta-row' },
          el('button', { class: 'btn small ghost', type: 'button', onclick: (e) => { shown = !shown; keyBox.textContent = shown ? d.licence.key : d.licence.key.slice(0, 10) + '••••••-••••••-••••••'; e.target.textContent = shown ? 'Hide key' : 'Show key'; } }, 'Show key'),
          el('button', { class: 'btn small ghost', type: 'button', onclick: async (e) => { try { await navigator.clipboard.writeText(d.licence.key); e.target.textContent = 'Copied'; } catch { } } }, 'Copy key')) : null,
        el('dl', { class: 'kv', style: 'margin-top:14px' }, el('dt', { text: 'Order' }), el('dd', { text: o.orderNumber }), el('dt', { text: 'Devices allowed' }), el('dd', { text: '1 computer at a time' }), el('dt', { text: 'Offline access' }), el('dd', { text: `Up to ${d.licence.offlineDays} days after each online check` }),
          el('dt', { text: 'Product updates' }), el('dd', { text: term(o.updatesMonths, o.updatesUntil) }), el('dt', { text: 'Technical support' }), el('dd', { text: term(o.supportMonths, o.supportUntil) })),
        el('h3', { style: 'margin-top:18px', text: 'Activated computer' }), devices,
        el('p', { class: 'muted', text: 'Moving to another computer? Run "node growthx/tools/growthx.mjs licence deactivate" on the old one, then activate on the new one. Lost the old computer? Use "licence reset-device --key YOUR-KEY --email YOUR-EMAIL" or contact support.' })));
    }
  }
  ord.replaceChildren(...(orders.length ? orders.map(o => el('tr', {}, el('td', { class: 'mono', text: o.orderNumber }), el('td', { text: dateTime(o.createdAt) }), el('td', { text: o.amount.display }), el('td', {}, statusPill(o.status)), el('td', { text: o.gateway === 'razorpay' ? 'Razorpay' : 'Cashfree' }), el('td', { text: o.paidAt ? date(o.paidAt) : '—' }))) : [el('tr', {}, el('td', { colspan: 6, class: 'muted', text: 'No orders yet.' }))]));

  // payment history (all payment events of the customer's orders)
  const pay = document.getElementById('payments-body'), rows = [];
  for (const o of orders.filter(x => x.status !== 'created')) { try { const d = await api(`/shop/orders/${o.id}`); for (const p of d.payments) rows.push([p.created_at, o.orderNumber, p]); for (const r of d.refunds) rows.push([r.created_at, o.orderNumber, { kind: 'refund', status: r.status, amount_paise: r.amount_paise, gateway_ref: r.gateway_refund_id }]); } catch { } }
  rows.sort((a, b) => new Date(b[0]) - new Date(a[0]));
  const label = { order_created: 'Payment started', payment_success: 'Payment successful', payment_failed: 'Payment failed', payment_cancelled: 'Payment cancelled', refund_initiated: 'Refund started', refund_processed: 'Refund processed', refund_failed: 'Refund failed', refund: 'Refund', amount_mismatch: 'Under review' };
  pay.replaceChildren(...(rows.length ? rows.map(([t, n, p]) => el('tr', {}, el('td', { text: dateTime(t) }), el('td', { class: 'mono', text: n }), el('td', { text: label[p.kind] || p.kind }), el('td', { text: p.amount_paise ? '₹' + (p.amount_paise / 100).toLocaleString('en-IN') : '—' }), el('td', { class: 'mono', text: p.gateway_ref || '' }))) : [el('tr', {}, el('td', { colspan: 5, class: 'muted', text: 'No payments yet.' }))]));

  // downloads
  const dl = document.getElementById('downloads');
  try {
    const d = await api('/shop/downloads');
    if (!d.entitled) dl.replaceChildren(el('p', { class: 'muted', text: 'Downloads appear here after a successful purchase.' }));
    else if (!d.releases.length) dl.replaceChildren(el('p', { class: 'muted', text: 'The download is being prepared. You will receive an e-mail, or contact support.' }));
    else dl.replaceChildren(...d.releases.map(r => el('div', { class: 'card', style: 'margin-bottom:12px' }, el('h3', { text: `GrowthX Tech AI Video Studio ${r.version}` }), el('p', { class: 'muted', text: `${(r.size_bytes / 1048576).toFixed(1)} MB · released ${date(r.released_at)}` }),
      r.notes ? el('p', { text: r.notes }) : null, el('p', { class: 'mono muted', text: 'SHA-256: ' + r.sha256 }), el('a', { class: 'btn', href: `${config.apiBase.replace(/\/+$/, '')}/shop/downloads/${r.id}` }, 'Download ZIP'))),
      d.updatesUntil ? el('p', { class: 'muted', text: `Your product updates run until ${date(d.updatesUntil)}. Versions released later are not included.` }) : null);
  } catch (e) { dl.replaceChildren(el('p', { class: 'muted', text: e.message })); }

  // profile
  const pf = document.getElementById('profile-form'); pf.name.value = cu.name; pf.phone.value = cu.phone || '';
  pf.addEventListener('submit', async (e) => { e.preventDefault(); try { await api('/shop/account', { method: 'PATCH', body: { name: pf.name.value, phone: pf.phone.value } }); msg(box, 'Saved.', 'ok'); } catch (err) { msg(box, err.message); } });
});
