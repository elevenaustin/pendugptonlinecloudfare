'use strict';
document.addEventListener('DOMContentLoaded', async () => {
  const { api, me, msg, param, config } = window.GX, f = document.getElementById('support-form'), box = document.getElementById('msg');
  const cu = await me(); if (cu) { f.name.value = cu.name; f.email.value = cu.email; }
  if (param('order')) f.orderNumber.value = param('order');
  const alt = document.getElementById('support-email'); if (alt && config.whatsappUrl && config.whatsapp) { alt.hidden = false; const a = alt.querySelector('a'); a.href = config.whatsappUrl; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'WhatsApp ' + config.whatsapp; } else if (alt && config.supportEmail) { alt.hidden = false; alt.querySelector('a').href = 'mailto:' + config.supportEmail; alt.querySelector('a').textContent = config.supportEmail; }
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); const b = f.querySelector('button[type=submit]'); b.disabled = true;
    try { const d = await api('/shop/support', { method: 'POST', body: { name: f.name.value, email: f.email.value, subject: f.subject.value, message: f.message.value, orderNumber: f.orderNumber.value || undefined } }); msg(box, `Thank you. Your ticket number is ${d.ticketNumber}. We reply by e-mail.`, 'ok'); f.subject.value = ''; f.message.value = ''; }
    catch (err) { msg(box, err.message); } finally { b.disabled = false; }
  });
});
