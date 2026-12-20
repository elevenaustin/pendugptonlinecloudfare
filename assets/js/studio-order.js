/* GrowthX Tech AI Video Studio — order page (order.html).
 *
 * Flow: Step 1 collects name, WhatsApp/mobile, email → Step 2 shows the order
 * (product + free bonuses) → Place Order opens Razorpay using Pendugpt.shop keyId.
 */
(function () {
  "use strict";
  var C = window.GX_CONFIG || {};
  var API = C.api || {};
  var RZP = C.razorpay || {};
  var RAZORPAY_KEY_ID = RZP.keyId || "rzp_live_TjWspxG8PkRKlr";
  var BASE_PAISE = Number(RZP.amountPaise) || 49900;
  var CURRENCY = RZP.currency || "INR";
  var WA_NUMBER = (C.brand && C.brand.whatsappNumber) || "919530730233";
  var WA_DISPLAY = (C.brand && C.brand.whatsapp) || "+91 9530730233";
  var WA_URL = (C.brand && C.brand.whatsappUrl) || ("https://wa.me/" + WA_NUMBER);
  var STORE_KEY = "gx-order";
  var $ = function (s, r) { return (r || document).querySelector(s); };

  var payStep = $('[data-order-step="pay"]');
  var doneStep = $('[data-order-step="done"]');
  var errBox = $("[data-order-error]");
  var placeBtn = $("[data-place-order]");
  var placeLabel = $("[data-place-label]");
  var contactView = $("[data-contact-view]");
  var contactWho = $("[data-contact-who]");
  var contactForm = $("[data-contact-form]");

  function formatINR(paise) {
    var rupees = Math.round(paise / 100);
    return "₹" + rupees.toLocaleString("en-IN");
  }
  function showError(m) { errBox.textContent = m || ""; }
  function supportLine() {
    return " If money was debited, message us on WhatsApp at " + WA_DISPLAY + " with your payment ID.";
  }

  /* ---------- Contact details from Step 1 / popup ---------- */
  var contact = null;
  try { contact = JSON.parse(sessionStorage.getItem(STORE_KEY) || "null"); } catch (e) { contact = null; }

  function validContact(c) {
    return !!(c && c.name && c.name.length >= 2 &&
      /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.email || "") &&
      String(c.phone || "").replace(/^\+?91/, "").length === 10);
  }
  function renderContact() {
    if (validContact(contact)) {
      contactWho.innerHTML = "";
      var n = document.createElement("strong"); n.textContent = contact.name;
      contactWho.appendChild(n);
      contactWho.appendChild(document.createElement("br"));
      contactWho.appendChild(document.createTextNode(contact.email + " · " + contact.phone));
      contactView.hidden = false;
      contactForm.hidden = true;
      $("[data-step1-n]").textContent = "✓";
      $("[data-step1-n]").classList.add("done-n");
    } else {
      contactView.hidden = true;
      openContactForm();
    }
  }
  function openContactForm() {
    var c = contact || {};
    contactForm.elements.name.value = c.name || "";
    contactForm.elements.email.value = c.email || "";
    contactForm.elements.phone.value = c.phone ? "+91" + String(c.phone).replace(/^\+?91/, "") : "";
    contactForm.hidden = false;
    contactView.hidden = true;
    $("[data-step1-n]").textContent = "1";
    $("[data-step1-n]").classList.remove("done-n");
  }
  $("[data-contact-edit-btn]").addEventListener("click", function () {
    openContactForm();
    contactForm.elements.name.focus();
  });
  contactForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var f = contactForm.elements;
    var next = {
      name: f.name.value.trim(),
      email: f.email.value.trim(),
      phone: f.phone.value.replace(/[^\d+]/g, ""),
      price: contact && contact.price || ""
    };
    var bad = null;
    var check = function (el, ok) { el.setAttribute("aria-invalid", ok ? "false" : "true"); if (!ok && !bad) bad = el; };
    check(f.name, next.name.length >= 2);
    check(f.email, /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(next.email));
    check(f.phone, next.phone.replace(/^\+?91/, "").length === 10);
    if (bad) { bad.focus(); showError({ name: "Please enter your full name.", email: "Please enter a valid email — your licence is sent here.", phone: "Please enter a 10-digit mobile number." }[bad.name]); return; }
    showError("");
    contact = next;
    try { sessionStorage.setItem(STORE_KEY, JSON.stringify(contact)); } catch (err) {}
    renderContact();
  });

  /* ---------- Order lines ---------- */
  var priceDisplay = (contact && contact.price) || C.fallbackDisplay || formatINR(BASE_PAISE);
  var currentPaise = BASE_PAISE;
  var ICONS = {
    video: '<span class="co-t-yt" aria-hidden="true"><svg viewBox="0 0 28 20"><path fill="#ff0000" d="M27.4 3.1A3.5 3.5 0 0 0 24.9.6C22.7 0 14 0 14 0S5.3 0 3.1.6A3.5 3.5 0 0 0 .6 3.1C0 5.3 0 10 0 10s0 4.7.6 6.9a3.5 3.5 0 0 0 2.5 2.5C5.3 20 14 20 14 20s8.7 0 10.9-.6a3.5 3.5 0 0 0 2.5-2.5c.6-2.2.6-6.9.6-6.9s0-4.7-.6-6.9z"/><path fill="#fff" d="M11.2 14.3 18.5 10l-7.3-4.3z"/></svg></span>',
    prompts: '<img class="co-t-gpt" src="/assets/img/chatgpt-prompts-logo.webp" alt="ChatGPT logo" width="56" height="56">',
    gift: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="13" rx="2"/><path d="M12 8v13M3 12h18M12 8S10 3 7.5 4.5 9 8 12 8zm0 0s2-5 4.5-3.5S15 8 12 8z"/></svg>'
  };
  function cell(html) { var td = document.createElement("td"); td.innerHTML = html; return td; }
  function esc(s) { var d = document.createElement("div"); d.textContent = s == null ? "" : String(s); return d.innerHTML; }
  function row(thumb, name, tag, amount) {
    var tr = document.createElement("tr");
    tr.appendChild(cell('<div class="item"><div class="thumb">' + thumb + '</div><div class="item-name">' + esc(name) + (tag ? '<span class="tag">' + esc(tag) + "</span>" : "") + "</div></div>"));
    var q = cell("× 1"); q.className = "qty"; tr.appendChild(q);
    var a = cell(esc(amount)); a.className = "amt"; tr.appendChild(a);
    return tr;
  }
  var items = $("[data-items]");
  var productName = ((C.brand && C.brand.fullName) || "AI Video Studio") + " (One-Time Payment)";
  var productImg = '<img class="co-t-gx" src="/assets/img/growthx-tech-logo.png?v=20261220" alt="GrowthX Tech" width="72" height="22">';
  items.appendChild(row(productImg, productName, "", priceDisplay));
  (C.checkoutBonuses || []).forEach(function (b) {
    items.appendChild(row(ICONS[b.icon] || ICONS.gift, b.title, "FREE", "₹0"));
  });
  $("[data-subtotal]").textContent = priceDisplay;
  $("[data-total]").textContent = priceDisplay;
  placeLabel.textContent = "Place Order" + (priceDisplay ? "  " + priceDisplay : "");

  /* ---------- Coupon ---------- */
  var appliedCoupon = null;
  var currentDisplay = priceDisplay;
  var couponMsg = $("[data-coupon-msg]");
  function showTotal(display, paise) {
    currentDisplay = display || priceDisplay;
    currentPaise = paise || BASE_PAISE;
    $("[data-total]").textContent = currentDisplay;
    placeLabel.textContent = "Place Order" + (currentDisplay ? "  " + currentDisplay : "");
  }
  $("[data-coupon-form]").addEventListener("submit", function (e) {
    e.preventDefault();
    var code = this.elements.code.value.trim().toUpperCase();
    if (!code) {
      appliedCoupon = null;
      showTotal(priceDisplay, BASE_PAISE);
      couponMsg.textContent = "Enter a coupon code.";
      return;
    }
    var promoCode = (C.promoCode || "LIMITED10").toUpperCase();
    var promoPct = Number(C.promoPercent) || 10;
    if (code === promoCode) {
      var discountedRupees = Math.round((BASE_PAISE / 100) * (100 - promoPct) / 100);
      var discountedPaise = discountedRupees * 100;
      var discountDisplay = formatINR(BASE_PAISE - discountedPaise);
      var totalDisplay = formatINR(discountedPaise);
      appliedCoupon = promoCode;
      showTotal(totalDisplay, discountedPaise);
      couponMsg.textContent = promoCode + " applied: " + discountDisplay + " off. You pay " + totalDisplay + ".";
    } else {
      appliedCoupon = null;
      showTotal(priceDisplay, BASE_PAISE);
      couponMsg.textContent = "This coupon code is not valid.";
    }
  });

  /* ---------- Pay (Razorpay via Pendugpt.shop Key) ---------- */
  function busy(on, label) {
    placeBtn.setAttribute("aria-busy", on ? "true" : "false");
    placeBtn.disabled = !!on;
    placeLabel.textContent = on ? (label || "Please wait…") : "Place Order" + (currentDisplay ? "  " + currentDisplay : "");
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

  placeBtn.addEventListener("click", function () {
    if (!validContact(contact)) {
      openContactForm();
      showError("Please add your name, email and mobile number first.");
      contactForm.elements.name.focus();
      return;
    }
    showError("");
    busy(true, "Opening Razorpay…");
    var data = contact;
    var phoneFormatted = "+91" + String(data.phone || "").replace(/^\+?91/, "");
    if (window.GX_PIXEL && window.GX_PIXEL.track) {
      window.GX_PIXEL.track("AddPaymentInfo", {
        content_name: (C.brand && C.brand.fullName) || "GrowthX Tech AI Video Studio",
        content_ids: ["ai-video-studio"],
        content_type: "product",
        value: Math.round(currentPaise / 100),
        currency: CURRENCY
      });
    }

    loadScript(C.razorpayScript || "https://checkout.razorpay.com/v1/checkout.js")
      .then(function () {
        if (typeof window.Razorpay !== "function") {
          throw new Error("Razorpay checkout could not load. Please try again.");
        }
        return new Promise(function (resolve, reject) {
          var r = new window.Razorpay({
            key: RAZORPAY_KEY_ID,
            amount: currentPaise,
            currency: CURRENCY,
            name: RZP.name || (C.brand && C.brand.company) || "GrowthX Tech",
            description: RZP.description || ((C.brand && C.brand.fullName) || "AI Video Studio") + " (One-Time Payment)",
            image: "/assets/img/growthx-tech-icon.png",
            prefill: {
              name: data.name,
              email: data.email,
              contact: phoneFormatted
            },
            notes: {
              product: API.productSlug || "ai-video-studio",
              customer_name: data.name,
              customer_email: data.email,
              whatsapp: phoneFormatted,
              coupon: appliedCoupon || "none"
            },
            theme: {
              color: "#7c3aed"
            },
            config: {
              display: {
                blocks: {
                  upi: {
                    name: "Instant UPI & QR (GPay / PhonePe / Paytm / BHIM)",
                    instruments: [
                      {
                        method: "upi",
                        flows: ["intent", "qr", "collect"],
                        apps: ["phonepe", "google_pay", "paytm", "bhim"]
                      }
                    ]
                  },
                  cards_and_more: {
                    name: "Cards, NetBanking & Wallets",
                    instruments: [
                      { method: "card" },
                      { method: "netbanking" },
                      { method: "wallet" }
                    ]
                  }
                },
                sequence: ["block.upi", "block.cards_and_more"],
                preferences: { show_default_blocks: true }
              }
            },
            handler: function (resp) {
              resolve({
                name: data.name,
                email: data.email,
                phone: phoneFormatted,
                paymentId: (resp && resp.razorpay_payment_id) || ("pay_" + Date.now().toString(36)),
                amountDisplay: currentDisplay,
                amountRupees: Math.round(currentPaise / 100)
              });
            },
            modal: {
              confirm_close: false,
              backdropclose: true,
              escape: true,
              ondismiss: function () {
                reject(new Error("Payment cancelled. You have not been charged."));
              }
            }
          });
          r.on("payment.failed", function (resp) {
            reject(new Error(((resp && resp.error && resp.error.description) || "Payment failed. Please try again.") + supportLine()));
          });
          r.open();
        });
      })
      .then(function (result) {
        var msg = "Hi GrowthX Tech! I just completed payment for AI Video Studio.\nName: " +
          result.name + "\nEmail: " + result.email + "\nPhone: " + result.phone +
          "\nAmount: " + result.amountDisplay + "\nPayment ID: " + result.paymentId;
        var waHref = WA_URL + "?text=" + encodeURIComponent(msg);

        $("[data-done-email]").textContent = result.email;
        var payIdEl = $("[data-done-payment-id]");
        if (payIdEl) payIdEl.textContent = result.paymentId;
        var waLink = $("[data-done-wa]");
        if (waLink) waLink.href = waHref;

        payStep.hidden = true;
        doneStep.hidden = false;
        try { sessionStorage.removeItem(STORE_KEY); } catch (e) {}
        busy(false);
        doneStep.scrollIntoView({ block: "center" });

        // Fire Meta Pixel Purchase event and wait for delivery before redirecting to WhatsApp
        var hasPixel = !!(window.GX_PIXEL && window.GX_PIXEL.enabled && window.GX_PIXEL.track);
        var goWhatsApp = function () {
          if (window.location) window.location.href = waHref;
        };
        if (hasPixel) {
          var purchaseParams = {
            content_name: (C.brand && C.brand.fullName) || "GrowthX Tech AI Video Studio",
            content_ids: ["ai-video-studio"],
            content_type: "product",
            num_items: 1,
            value: result.amountRupees || 499,
            currency: CURRENCY
          };
          if (typeof window.GX_PIXEL.trackAndFlush === "function") {
            window.GX_PIXEL.trackAndFlush("Purchase", purchaseParams, result.paymentId, goWhatsApp);
          } else {
            window.GX_PIXEL.track("Purchase", purchaseParams, result.paymentId);
            setTimeout(goWhatsApp, 1500);
          }
        } else {
          goWhatsApp();
        }
      })
      .catch(function (err) {
        showError(err.message);
        busy(false);
      });
  });

  renderContact();
})();
