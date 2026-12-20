// Sign in, register, forgot / reset password, e-mail confirmation.
'use strict';
document.addEventListener('DOMContentLoaded', () => {
  const { api, msg, param, go } = window.GX, box = document.getElementById('msg');
  const next = () => { const n = param('next') || 'account/'; return /^[a-z0-9/._-]+(\?[a-z0-9=&_-]*)?$/i.test(n) && !n.includes('//') ? n : 'account/'; };
  const form = (id, fn) => { const f = document.getElementById(id); if (!f) return; f.addEventListener('submit', async (e) => { e.preventDefault(); const b = f.querySelector('button[type=submit]'); b.disabled = true; msg(box, ''); try { await fn(f); } catch (err) { msg(box, err.message); } finally { b.disabled = false; } }); };
  form('login-form', async (f) => { await api('/shop/auth/login', { method: 'POST', body: { email: f.email.value, password: f.password.value } }); go(next()); });
  form('register-form', async (f) => {
    if (f.password.value !== f.password2.value) throw new Error('The two passwords do not match.');
    await api('/shop/auth/register', { method: 'POST', body: { name: f.name.value, email: f.email.value, phone: f.phone.value, password: f.password.value } }); go(next());
  });
  form('forgot-form', async (f) => { const d = await api('/shop/auth/forgot', { method: 'POST', body: { email: f.email.value } }); msg(box, d.message, 'ok'); f.reset(); });
  form('reset-form', async (f) => {
    if (f.password.value !== f.password2.value) throw new Error('The two passwords do not match.');
    const d = await api('/shop/auth/reset', { method: 'POST', body: { token: param('token') || '', password: f.password.value } }); msg(box, d.message + ' Redirecting…', 'ok'); setTimeout(() => go('login.html'), 1500);
  });
  if (document.getElementById('verify-page')) {
    api('/shop/auth/verify-email', { method: 'POST', body: { token: param('token') || '' } })
      .then(() => msg(box, 'Thank you — your e-mail address is confirmed.', 'ok'))
      .catch((e) => msg(box, e.message));
  }
  document.querySelectorAll('[data-keep-next]').forEach(a => { const n = param('next'); if (n) a.href += (a.href.includes('?') ? '&' : '?') + 'next=' + encodeURIComponent(n); });
});
