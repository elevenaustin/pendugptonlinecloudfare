/* GrowthX Tech AI Video Studio — Checkout page UI enhancements
 * Works alongside studio-order.js without changing any Razorpay/licensing backend logic.
 */
(function () {
  "use strict";

  var C = window.GX_CONFIG || {};
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }

  /* ===== TWO-STEP CHECKOUT NAVIGATION (wraps studio-order.js cleanly) ===== */
  var tab1 = $('[data-co-tab="1"]');
  var tab2 = $('[data-co-tab="2"]');
  var panel1 = $('[data-co-panel="1"]');
  var panel2 = $('[data-co-panel="2"]');
  var step1Form = $("[data-co-step1-form]");
  var step1Err = $("[data-co-step1-err]");
  var hiddenContactForm = $("[data-contact-form]");

  function hasValidContact() {
    try {
      var c = JSON.parse(sessionStorage.getItem("gx-order") || "null");
      return !!(c && c.name && c.name.length >= 2 &&
        /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.email || "") &&
        String(c.phone || "").replace(/^\+?91/, "").length === 10);
    } catch (e) {
      return false;
    }
  }

  function prefillStep1FromStorage() {
    if (!step1Form) return;
    try {
      var c = JSON.parse(sessionStorage.getItem("gx-order") || "null");
      if (!c) return;
      step1Form.elements.full_name.value = String(c.name || "").trim();
      step1Form.elements.phone.value = c.phone ? String(c.phone).replace(/^\+?91/, "") : "";
      step1Form.elements.email.value = c.email || "";
    } catch (e) {}
  }

  function goToStep(n) {
    if (!panel1 || !panel2) return;
    var isOne = n === 1;
    panel1.hidden = !isOne;
    panel2.hidden = isOne;
    if (tab1) tab1.setAttribute("aria-current", isOne ? "step" : "false");
    if (tab2) tab2.setAttribute("aria-current", isOne ? "false" : "step");
    if (isOne) prefillStep1FromStorage();
  }

  if (step1Form) {
    step1Form.addEventListener("submit", function (e) {
      e.preventDefault();
      var f = step1Form.elements;
      var nm = f.full_name.value.trim();
      var ph = f.phone.value.replace(/[^\d+]/g, "");
      var em = f.email.value.trim();

      var bad = null;
      var check = function (el, ok) {
        el.setAttribute("aria-invalid", ok ? "false" : "true");
        if (!ok && !bad) bad = el;
      };
      check(f.full_name, nm.length >= 2);
      check(f.phone, ph.replace(/^\+?91/, "").length === 10);
      check(f.email, /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em));

      if (bad) {
        bad.focus();
        if (step1Err) {
          step1Err.textContent = {
            full_name: "Please enter your full name.",
            phone: "Please enter a valid 10-digit WhatsApp / mobile number.",
            email: "Please enter a valid email address — your licence is sent here."
          }[bad.name];
        }
        return;
      }
      if (step1Err) step1Err.textContent = "";

      if (hiddenContactForm) {
        hiddenContactForm.elements.name.value = nm;
        hiddenContactForm.elements.email.value = em;
        hiddenContactForm.elements.phone.value = ph;
        hiddenContactForm.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
      }
      if (window.GX_PIXEL && window.GX_PIXEL.track) {
        var basePrice = (C.razorpay && C.razorpay.amountPaise ? C.razorpay.amountPaise / 100 : 499);
        window.GX_PIXEL.track("Lead", {
          content_name: (C.brand && C.brand.fullName) || "GrowthX Tech AI Video Studio",
          value: basePrice,
          currency: "INR"
        });
        window.GX_PIXEL.track("InitiateCheckout", {
          content_name: (C.brand && C.brand.fullName) || "GrowthX Tech AI Video Studio",
          content_ids: ["ai-video-studio"],
          content_type: "product",
          num_items: 1,
          value: basePrice,
          currency: "INR"
        });
      }
      goToStep(2);
    });
  }

  var editBtn = $("[data-contact-edit-btn]");
  if (editBtn) {
    editBtn.addEventListener("click", function () {
      goToStep(1);
    });
  }
  if (tab1) {
    tab1.addEventListener("click", function () { goToStep(1); });
  }
  if (tab2) {
    tab2.addEventListener("click", function () {
      if (hasValidContact()) goToStep(2);
      else if (step1Form) step1Form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
    });
  }

  // Initialize on Step 2 if contact already exists, else Step 1
  goToStep(hasValidContact() ? 2 : 1);

  /* ===== COUPON COPY + AUTOFILL ===== */
  var promoCode = C.promoCode || "LIMITED10";
  $$("[data-co-promo]").forEach(function (el) { el.textContent = promoCode; });

  function copyPromo(btn) {
    var span = $("span", btn);
    var orig = span ? span.textContent : "Copy Code";
    var couponInput = $('[data-coupon-form] input[name="code"]');
    if (couponInput) couponInput.value = promoCode;

    var done = function () {
      btn.classList.add("ok");
      if (span) span.textContent = "Copied!";
      setTimeout(function () {
        btn.classList.remove("ok");
        if (span) span.textContent = orig;
      }, 2200);
    };

    var fallbackCopy = function () {
      var ta = document.createElement("textarea");
      ta.value = promoCode;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
      done();
    };

    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(promoCode).then(done, fallbackCopy);
    } else {
      fallbackCopy();
    }
  }

  $$("[data-co-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () { copyPromo(btn); });
  });

  /* ===== GIFT COUPON POPUP (matches attached screenshot) ===== */
  var popup = document.getElementById("gx-coupon-popup");
  var popClose = document.getElementById("gx-pop-close");
  var popMin = document.getElementById("gx-pop-min");
  var popSec = document.getElementById("gx-pop-sec");

  if (popup && C.promoCode) {
    var popLeft = 300; // 5-minute auto-reset urgency window
    function tickPop() {
      if (popLeft <= 0) popLeft = 300;
      if (popMin) popMin.textContent = pad(Math.floor(popLeft / 60));
      if (popSec) popSec.textContent = pad(popLeft % 60);
      popLeft--;
    }
    tickPop();
    setInterval(tickPop, 1000);

    function openPopup() {
      popup.hidden = false;
    }
    function closePopup() {
      popup.hidden = true;
      try { sessionStorage.setItem("gx-co-pop-closed", "1"); } catch (e) {}
    }

    if (popClose) popClose.addEventListener("click", closePopup);
    popup.addEventListener("click", function (e) {
      if (e.target === popup) closePopup();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !popup.hidden) closePopup();
    });

    // Show automatically shortly after landing unless dismissed in this session
    var alreadyClosed = false;
    try { alreadyClosed = sessionStorage.getItem("gx-co-pop-closed") === "1"; } catch (e) {}
    if (!alreadyClosed) {
      setTimeout(openPopup, 900);
    }
  }

  /* ===== TUTORIAL VIDEO PLAYER ===== */
  $$(".bz-demo").forEach(function (box) {
    var vid = $("video", box);
    var playBtn = $(".bz-dpl", box);
    if (!vid || !playBtn) return;
    var clearLoading = function () { box.classList.remove("ld"); };
    var resetOverlay = function () { clearLoading(); vid.controls = false; box.classList.remove("on"); };
    playBtn.addEventListener("click", function () {
      if (!vid.getAttribute("src")) vid.src = vid.getAttribute("data-src");
      vid.muted = false;
      vid.defaultMuted = false;
      vid.volume = 1;
      vid.controls = true;
      box.classList.add("on");
      if (vid.readyState < 3) box.classList.add("ld");
      var p = vid.play();
      if (p && p.catch) {
        p.catch(function () {
          vid.muted = true;
          var p2 = vid.play();
          if (p2 && p2.catch) p2.catch(resetOverlay);
        });
      }
    });
    vid.addEventListener("playing", clearLoading);
    vid.addEventListener("pause", clearLoading);
    vid.addEventListener("error", resetOverlay);
    vid.addEventListener("ended", resetOverlay);
    var poster = vid.getAttribute("data-poster");
    if (poster) vid.poster = poster;
    if ("IntersectionObserver" in window) {
      var warmObs = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) {
          if (!vid.getAttribute("src")) {
            vid.preload = "auto";
            vid.src = vid.getAttribute("data-src");
          }
          warmObs.disconnect();
        }
      }, { rootMargin: "900px 0px" });
      warmObs.observe(box);
    }
  });

  /* ===== FAQ ACCORDION ===== */
  var faqHost = $("[data-faq]");
  var faqs = (C.faq || []).filter(function (x) { return x && x.q && x.a; });
  if (faqHost && faqs.length) {
    faqHost.innerHTML = faqs.map(function (x, i) {
      return "<details" + (i === 0 ? " open" : "") + "><summary>" + esc(x.q) + "</summary><p>" + esc(x.a) + "</p></details>";
    }).join("");
  }
})();
