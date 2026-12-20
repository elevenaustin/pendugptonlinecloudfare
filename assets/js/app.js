// Shared site code: API client (credentialed CORS to the GrowthX Tech API), header state, helpers.
'use strict';
(() => {
  const C = window.GX_CONFIG || {};
  const base = (C.apiBase || '').replace(/\/+$/, '');
  let csrf = '';
  const root = (() => { const s = document.currentScript?.src || ''; const i = s.indexOf('/assets/js/'); return i > 0 ? s.slice(0, i) : ''; })();

  async function api(path, opts = {}) {
    const headers = { Accept: 'application/json' };
    if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
    if (opts.method && opts.method !== 'GET' && csrf) headers['X-CSRF-Token'] = csrf;
    let res;
    try { res = await fetch(base + path, { method: opts.method || 'GET', headers, credentials: 'include', body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined }); }
    catch { throw Object.assign(new Error('Could not reach the GrowthX Tech server. Check your internet connection and try again.'), { status: 0 }); }
    let data = null; try { data = await res.json(); } catch { data = null; }
    if (data && data.csrfToken) csrf = data.csrfToken;
    if (!res.ok) throw Object.assign(new Error((data && data.message) || `Request failed (HTTP ${res.status})`), { status: res.status, code: data && data.error, data });
    return data;
  }
  let meP = null;
  const me = (fresh) => { if (!meP || fresh) meP = api('/shop/auth/me').then(d => d.customer).catch(() => null); return meP; };

  const el = (tag, props = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) { if (v == null) continue; if (k === 'class') n.className = v; else if (k === 'text') n.textContent = v; else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v); }
    for (const k of kids) if (k != null && k !== false) n.append(k instanceof Node ? k : document.createTextNode(String(k)));
    return n;
  };
  const msg = (box, text, kind = 'error') => { if (!box) return; box.className = 'msg ' + kind; box.textContent = text; box.hidden = !text; };
  const date = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
  const dateTime = (d) => (d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
  const term = (m, until) => (m === null ? 'Lifetime' : m === 0 ? 'Not included' : m == null ? '—' : `${m} months${until ? ' (until ' + date(until) + ')' : ''}`);
  const statusPill = (s) => el('span', { class: 'pill ' + ({ paid: 'ok', active: 'ok', pending: 'warn', created: 'warn', review: 'warn', partially_refunded: 'warn', suspended: 'warn', failed: 'bad', revoked: 'bad', refunded: 'bad', expired: 'mute', cancelled: 'mute' }[s] || 'mute'), text: ({ partially_refunded: 'partly refunded', review: 'under review' }[s] || s) });
  const param = (k) => new URLSearchParams(location.search).get(k);
  const go = (p) => { location.href = root + '/' + p.replace(/^\//, ''); };
  const loadScript = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.async = true; s.onload = ok; s.onerror = () => no(new Error('The payment window could not be loaded. Disable ad/script blockers for this page and try again.')); document.head.append(s); });

  async function header() {
    const t = document.querySelector('.nav-toggle'), n = document.querySelector('.nav');
    t?.addEventListener('click', () => { const o = n.classList.toggle('open'); t.setAttribute('aria-expanded', String(o)); });
    const link = document.querySelector('[data-account-link]');
    if (link) { const cu = await me(); link.textContent = cu ? 'My account' : 'Sign in'; link.href = root + (cu ? '/account/' : '/login.html'); }
  }
  document.addEventListener('DOMContentLoaded', () => { header(); const y = document.querySelector('[data-year]'); if (y) y.textContent = new Date().getFullYear(); });
  window.GX = { api, me, el, msg, date, dateTime, term, statusPill, param, go, root, loadScript, config: C, setCsrf: (t) => { csrf = t; } };
})();
