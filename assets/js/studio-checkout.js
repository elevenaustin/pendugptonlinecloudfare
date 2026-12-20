/* GrowthX Tech AI Video Studio — guest checkout (no account).
 *
 * Flow: Buy → name, email, phone (this popup) → order.html (order summary) → Razorpay → licence key + download link by email.
 *
 * The browser never creates licences or decides that a payment succeeded.
 * The licensing server must:
 *   POST {base}/shop/guest/checkout
 *        body { name, email, phone, product, idempotencyKey }
 *        -> { orderId, razorpay: { key, orderId, amount, currency } }
 *   POST {base}/shop/guest/verify
 *        body { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature }
 *        -> { ok: true }  after checking the signature with Razorpay, issuing the
 *           one-device lifetime licence and emailing the key + Drive download link.
 *   It should also handle the Razorpay `payment.captured` webhook so a closed tab
 *   never loses a licence.
 */
(function () {
  "use strict";
  var C = window.GX_CONFIG || {};
  var API = C.api || {};
  var EP = (API.guest || {});
  var $ = function (s, r) { return (r || document).querySelector(s); };

  var dlg = $("[data-checkout]");
  if (!dlg) return;
  var form = $("[data-co-form]", dlg);
  var errBox = $("[data-co-error]", dlg);
  var payBtn = $("[data-co-pay]", dlg);
  var stepForm = $("[data-co-step='form']", dlg);
  var stepDone = $("[data-co-step='done']", dlg);
  var lastTrigger = null;
  var idem = newKey();

  function newKey() {
    return (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2);
  }
  function showError(m) { errBox.textContent = m || ""; }
  function busy(on, label) {
    payBtn.setAttribute("aria-busy", on ? "true" : "false");
    payBtn.disabled = !!on;
    payBtn.textContent = on ? (label || "Please wait…") : payLabel();
  }
  function payLabel() {
    var p = window.GX && window.GX.product && window.GX.product.price && window.GX.product.price.display;
    return "Continue to payment";
  }
  function supportLine() {
    return C.brand && C.brand.supportEmail ? " If money was debited, email " + C.brand.supportEmail + " with your payment ID." : "";
  }

  function loadScript(src) {
    return new Promise(function (res, rej) {
      if (window.Razorpay) return res();
      var s = document.createElement("script");
      s.src = src; s.async = true; s.onload = res;
      s.onerror = function () { rej(new Error("Could not open Razorpay. Check your connection or turn off ad blockers and try again.")); };
      document.head.appendChild(s);
    });
  }

  function post(path, body) {
    return fetch(API.base.replace(/\/$/, "") + path, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok) throw new Error(d.message || d.error || "Something went wrong (" + r.status + "). Please try again.");
        return d;
      });
    }, function () {
      throw new Error("Payments are not available right now. Please try again in a few minutes" +
        (C.brand && C.brand.supportEmail ? " or email " + C.brand.supportEmail : "") + ".");
    });
  }

  /* ---------- Open / close ---------- */
  function open(trigger) {
    lastTrigger = trigger || null;
    stepForm.hidden = false; stepDone.hidden = true;
    showError(""); busy(false);
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
    var first = form.elements.name; first && first.focus();
  }
  window.GX = window.GX || {};
  window.GX.openCheckout = open;
  dlg.addEventListener("close", function () { lastTrigger && lastTrigger.focus && lastTrigger.focus(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg && !payBtn.disabled) dlg.close(); });
  $("[data-co-close]", dlg).addEventListener("click", function () { dlg.close(); });
  var doneClose = $("[data-co-done-close]", dlg);
  if (doneClose) doneClose.addEventListener("click", function () { dlg.close(); });

  /* ---------- Validation ---------- */
  function readForm() {
    var name = form.elements.name.value.trim();
    var email = form.elements.email.value.trim();
    var phone = form.elements.phone.value.replace(/[^\d+]/g, "");
    var bad = null;
    var check = function (el, ok) { el.setAttribute("aria-invalid", ok ? "false" : "true"); if (!ok && !bad) bad = el; };
    check(form.elements.name, name.length >= 2);
    check(form.elements.email, /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email));
    check(form.elements.phone, phone.replace(/^\+?91/, "").length === 10);
    if (bad) {
      bad.focus();
      throw new Error({ name: "Please enter your full name.", email: "Please enter a valid email — your licence is sent here.", phone: "Please enter a 10-digit mobile number." }[bad.name]);
    }
    return { name: name, email: email, phone: phone };
  }

  /* ---------- Pay ---------- */
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var data;
    try { data = readForm(); } catch (err) { return showError(err.message); }
    showError("");
    // Step 2 (order summary + Razorpay) lives on the order page (order.html).
    var price = window.GX && window.GX.product && window.GX.product.price && window.GX.product.price.display;
    try {
      sessionStorage.setItem("gx-order", JSON.stringify({ name: data.name, email: data.email, phone: data.phone, price: price || "" }));
    } catch (err) {}
    busy(true, "Opening checkout…");
    window.location.href = (C.links && C.links.order) || "/order.html";
  });
  // Back button from the order page: reset the button.
  window.addEventListener("pageshow", function () { busy(false); });
})();
