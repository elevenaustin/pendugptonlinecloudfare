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

  function sendBeaconFallback(eventName, params, eventId) {
    try {
      var q = [
        "id=" + encodeURIComponent(pixelId),
        "ev=" + encodeURIComponent(eventName),
        "dl=" + encodeURIComponent(window.location.href || ""),
        "rl=" + encodeURIComponent(document.referrer || ""),
        "if=false",
        "ts=" + Date.now(),
        "noscript=1"
      ];
      if (eventId) q.push("eid=" + encodeURIComponent(String(eventId)));
      if (params && typeof params === "object") {
        Object.keys(params).forEach(function (k) {
          var v = params[k];
          if (v === undefined || v === null) return;
          q.push("cd[" + encodeURIComponent(k) + "]=" + encodeURIComponent(typeof v === "object" ? JSON.stringify(v) : String(v)));
        });
      }
      var url = "https://www.facebook.com/tr/?" + q.join("&");
      if (navigator.sendBeacon) {
        navigator.sendBeacon(url);
      } else if (window.fetch) {
        window.fetch(url, { mode: "no-cors", keepalive: true }).catch(function () {});
      } else {
        new Image().src = url;
      }
    } catch (e) {}
  }

  function flushAndWait(eventName, params, eventId, done) {
    track(eventName, params, eventId);
    var start = Date.now();
    var timer = setInterval(function () {
      var loaded = !!(window.fbq && window.fbq.callMethod);
      var elapsed = Date.now() - start;
      if (loaded && elapsed >= 1200) {
        clearInterval(timer);
        done();
      } else if (elapsed >= 2500) {
        clearInterval(timer);
        if (!loaded) sendBeaconFallback(eventName, params, eventId);
        done();
      }
    }, 150);
  }

  window.GX_PIXEL = {
    enabled: !!pixelId,
    pixelId: pixelId,
    track: track,
    trackAndFlush: flushAndWait
  };

  if (!pixelId) return;

  var alreadyBooted = typeof window.fbq === "function" && window.fbq.loaded;
  if (!alreadyBooted) {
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
  }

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
