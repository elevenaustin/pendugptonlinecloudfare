/* GrowthX Tech AI Video Studio — Meta Pixel (Facebook Ads) Integration
 * Reads window.GX_CONFIG.metaPixelId. No-ops cleanly when metaPixelId is empty.
 */
(function () {
  "use strict";
  var C = window.GX_CONFIG || {};
  var pixelId = String(C.metaPixelId || "").trim();

  function track(eventName, params, eventId) {
    if (!pixelId || typeof window.fbq !== "function") return;
    try {
      if (eventId) {
        window.fbq("track", eventName, params || {}, { eventID: String(eventId) });
      } else {
        window.fbq("track", eventName, params || {});
      }
    } catch (e) {}
  }

  window.GX_PIXEL = {
    enabled: !!pixelId,
    pixelId: pixelId,
    track: track
  };

  if (!pixelId) return;

  !(function (f, b, e, v, n, t, s) {
    if (f.fbq) return;
    n = f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    };
    if (!f._fbq) f._fbq = n;
    n.push = n;
    n.loaded = !0;
    n.version = "2.0";
    n.queue = [];
    t = b.createElement(e);
    t.async = !0;
    t.src = v;
    s = b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t, s);
  })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");

  window.fbq("init", pixelId);
  window.fbq("track", "PageView");

  var basePrice = (C.razorpay && C.razorpay.amountPaise ? C.razorpay.amountPaise / 100 : 499);
  var isOrderPage = /\/order(\.html)?$/i.test(window.location.pathname || "");

  if (!isOrderPage) {
    track("ViewContent", {
      content_name: (C.brand && C.brand.fullName) || "GrowthX Tech AI Video Studio",
      content_ids: ["ai-video-studio"],
      content_type: "product",
      value: basePrice,
      currency: "INR"
    });

    document.addEventListener("click", function (e) {
      var buy = e.target.closest ? e.target.closest("[data-buy]") : null;
      if (!buy) return;
      track("InitiateCheckout", {
        content_name: (C.brand && C.brand.fullName) || "GrowthX Tech AI Video Studio",
        content_ids: ["ai-video-studio"],
        content_type: "product",
        num_items: 1,
        value: basePrice,
        currency: "INR"
      });
    });
  }
})();
