/* GrowthX Tech AI Video Studio — page behaviour.
   Renders config-driven content, loads the live price, and runs the
   scroll/demo animations. No dependencies. */
(function () {
  "use strict";
  var C = window.GX_CONFIG || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduceMotion = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  window.GX = window.GX || {};

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function money(n) {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: C.currency || "INR", maximumFractionDigits: 0 }).format(n);
  }
  function setAll(sel, text) { $$(sel).forEach(function (el) { el.textContent = text; }); }

  /* ---------- Static facts ---------- */
  setAll("[data-styles]", C.stylesCount);
  setAll("[data-styles-foot]", C.stylesCount + " styles");
  if (C.licence) {
    setAll("[data-lic-devices]", C.licence.devices);
    setAll("[data-lic-offline]", C.licence.offlineDays);
    setAll("[data-lic-updates]", C.licence.updates);
  }
  setAll("[data-year]", new Date().getFullYear());
  $$("[data-link]").forEach(function (a) {
    var key = a.getAttribute("data-link");
    if (C.links && C.links[key]) a.href = C.links[key];
  });
  var mail = $("[data-support-email]");
  if (mail && C.brand) {
    if (C.brand.whatsappUrl && C.brand.whatsapp) {
      mail.href = C.brand.whatsappUrl;
      mail.target = "_blank";
      mail.rel = "noopener";
      mail.textContent = "WhatsApp " + C.brand.whatsapp;
    } else if (C.brand.supportEmail) {
      mail.href = "mailto:" + C.brand.supportEmail;
      mail.textContent = C.brand.supportEmail;
    }
  }

  /* ---------- Price (live from the existing store) ---------- */
  var BUY_URL = (C.links && C.links.checkout) || "/checkout.html";
  function applyProduct(p) {
    window.GX.product = p;
    var display = p && p.price && p.price.display ? String(p.price.display) : (C.fallbackDisplay || null);
    setAll("[data-price]", display || "See price at checkout");
    setAll("[data-price-inline]", display || "");
    document.documentElement.classList.toggle("no-price", !display);
    var phrase = $("[data-price-phrase]");
    if (phrase) {
      phrase.textContent = "";
      if (display) { phrase.append("for a one-time payment of "); var sp = document.createElement("span"); sp.className = "accent"; sp.textContent = display; phrase.append(sp); }
      else phrase.textContent = "for one simple one-time payment";
    }
    var cmp = display && C.compareAtDisplay;
    $$("[data-compare]").forEach(function (el) { el.hidden = !cmp; if (cmp) el.textContent = C.compareAtDisplay; });
    var disc = $("[data-discount]");
    if (disc) {
      var num = function (x) { return Number(String(x).replace(/[^0-9.]/g, "")); };
      var pct = cmp ? Math.round((1 - num(display) / num(C.compareAtDisplay)) * 100) : 0;
      disc.hidden = !(pct > 0);
      if (pct > 0) disc.textContent = pct + "% off";
    }
    var line = $("[data-compare-line]");
    if (line && cmp) { line.textContent = ""; var st = document.createElement("s"); st.textContent = C.compareAtDisplay; line.append(st); }
    if (p && p.licence && p.licence.offlineDays) setAll("[data-lic-offline]", p.licence.offlineDays);
    var soon = p && p.available === false;
    $$("[data-buy]").forEach(function (b) {
      if (b.tagName === "A") b.href = "#buy";
      b.setAttribute("aria-disabled", soon ? "true" : "false");
    });
    document.documentElement.classList.toggle("coming-soon", !!soon);
    if (soon) setAll("[data-price]", "Coming soon");
  }
  applyProduct(null);
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-buy]");
    if (!t) return;
    e.preventDefault();
    if (t.getAttribute("aria-disabled") === "true") return;
    if (window.GX && window.GX.openCheckout) window.GX.openCheckout(t);
  });

  if (C.api && C.api.base) {
    var ctl = "AbortController" in window ? new AbortController() : null;
    var t = setTimeout(function () { ctl && ctl.abort(); }, 8000);
    fetch(C.api.base + C.api.endpoints.product, { signal: ctl && ctl.signal, credentials: "include", headers: { Accept: "application/json" } })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (d) { applyProduct(d && d.product ? d.product : d); })
      .catch(function (e) { console.warn("[GX] product unavailable, showing fallback:", e.message); })
      .finally(function () { clearTimeout(t); });
  }

  /* ---------- Promo code (only if configured) ---------- */
  if (C.promoCode || C.offerEndsAt) $("[data-offer-card]").hidden = false;
  if (C.promoCode) {
    $("[data-promo]").hidden = false;
    $("[data-promo-code]").textContent = C.promoCode;
    if (C.promoRibbon) $("[data-ribbon]").textContent = C.promoRibbon;
    $("[data-promo-hint]").textContent = "Apply it at checkout for an extra " + (C.promoPercent ? C.promoPercent + "% off." : "discount.");
    var copyBtn = $("[data-copy-promo]"), copyLabel = $("[data-copy-label]");
    copyBtn.setAttribute("aria-label", "Copy promo code " + C.promoCode);
    copyBtn.addEventListener("click", function () {
      var write = navigator.clipboard && window.isSecureContext
        ? navigator.clipboard.writeText(C.promoCode)
        : new Promise(function (res, rej) {
            var t = document.createElement("textarea");
            t.value = C.promoCode; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0";
            document.body.appendChild(t); t.select();
            var ok = document.execCommand("copy"); document.body.removeChild(t);
            ok ? res() : rej();
          });
      write.then(function () { copyLabel.textContent = "Copied ✓"; copyBtn.classList.add("copied"); })
        .catch(function () { copyLabel.textContent = "Select: " + C.promoCode; })
        .finally(function () { setTimeout(function () { copyLabel.textContent = "Copy code"; copyBtn.classList.remove("copied"); }, 2000); });
    });
  }

  /* ---------- Countdown (only with a real, fixed end date) ---------- */
  if (C.offerEndsAt) {
    var end = new Date(C.offerEndsAt).getTime();
    var cd = $("[data-countdown]");
    var tick = function () {
      var ms = end - Date.now();
      if (!(ms > 0)) { cd.hidden = true; if (!C.promoCode) $("[data-offer-card]").hidden = true; return false; }
      cd.hidden = false;
      var s = Math.floor(ms / 1000);
      var parts = { d: Math.floor(s / 86400), h: Math.floor(s % 86400 / 3600), m: Math.floor(s % 3600 / 60), s: s % 60 };
      Object.keys(parts).forEach(function (k) { $('[data-cd="' + k + '"]').textContent = String(parts[k]).padStart(2, "0"); });
      // Show only the units that matter, like the reference (Minutes : Seconds near the end)
      var showD = parts.d > 0, showH = showD || parts.h > 0;
      $('[data-unit="d"]').hidden = !showD; $('[data-sep="d"]').hidden = !showD;
      $('[data-unit="h"]').hidden = !showH; $('[data-sep="h"]').hidden = !showH;
      return true;
    };
    if (tick()) setInterval(tick, 1000);
  }

  /* ---------- Hero demo ---------- */
  var stage = $("[data-demo-stage]");
  function mediaEmbed(src, label) {
    if (/youtube\.com|youtu\.be/.test(src)) {
      var id = (src.match(/(?:v=|youtu\.be\/|embed\/)([\w-]{6,})/) || [])[1];
      return '<iframe src="https://www.youtube-nocookie.com/embed/' + esc(id) + '?rel=0" title="' + esc(label) + '" loading="lazy" allow="accelerometer; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';
    }
    return '<video src="' + esc(src) + '" controls playsinline preload="metadata" aria-label="' + esc(label) + '"></video>';
  }
  if (C.demoVideo) {
    // Reference-style player: poster + big play button + "Watch with sound · m:ss".
    stage.innerHTML =
      '<video class="hero-video" preload="metadata" playsinline' + (C.demoPoster ? ' poster="' + esc(C.demoPoster) + '"' : "") + '>' +
        '<source src="' + esc(C.demoVideo) + '" type="video/mp4"></video>' +
      '<button type="button" class="play-big" aria-label="Play demo video with sound"><svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></button>' +
      '<button type="button" class="sound-pill"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg><span>Watch with sound<span data-pill-dur></span></span></button>';
    var hv = $(".hero-video", stage);
    var title = $("[data-demo-title]"); if (title) title.textContent = "ai-video-studio · demo.mp4";
    var foot = $("[data-demo-foot]"); if (foot) foot.textContent = C.demoFoot || "";
    var fmt = function (t) { t = Math.round(t || 0); return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0"); };
    hv.addEventListener("loadedmetadata", function () {
      $("[data-pill-dur]", stage).textContent = " · " + fmt(hv.duration);
      var d = $("[data-demo-dur]"); if (d) d.textContent = fmt(hv.duration);
    });
    var start = function () {
      stage.classList.add("playing");
      hv.muted = false; hv.controls = true;
      hv.play().catch(function () { hv.muted = true; hv.play().catch(function () {}); });
    };
    $(".play-big", stage).addEventListener("click", start);
    $(".sound-pill", stage).addEventListener("click", start);
  } else {
    var mock = $(".mock", stage);
    // Phone plays the real renders on a loop (muted, no sound autoplay)
    var phone = $(".mock-phone", stage);
    var reels = (C.showcase || []).filter(function (r) { return r.video; });
    if (phone && reels.length) {
      var hv = document.createElement("video");
      hv.muted = true; hv.playsInline = true; hv.setAttribute("playsinline", ""); hv.preload = "auto";
      hv.setAttribute("aria-label", "Sample videos made with AI Video Studio");
      var idx = 0;
      var load = function () { hv.poster = reels[idx].poster || ""; hv.src = reels[idx].video; if (!reduceMotion) hv.play().catch(function () {}); };
      hv.addEventListener("ended", function () { idx = (idx + 1) % reels.length; load(); });
      phone.appendChild(hv);
      load();
    }
    var typed = $("[data-typed]", stage);
    var steps = $$(".mock-steps li", stage);
    var prompt = "make a video about SIP vs FD";
    var run = function () {
      var i = 0;
      typed.textContent = "";
      steps.forEach(function (li) { li.classList.remove("done"); });
      mock.classList.remove("play");
      var type = setInterval(function () {
        typed.textContent = prompt.slice(0, ++i);
        if (i >= prompt.length) {
          clearInterval(type);
          steps.forEach(function (li, n) { setTimeout(function () { li.classList.add("done"); }, 450 * (n + 1)); });
          setTimeout(function () { mock.classList.add("play"); }, 450 * steps.length + 200);
        }
      }, 55);
    };
    if (reduceMotion) {
      typed.textContent = prompt;
      steps.forEach(function (li) { li.classList.add("done"); });
    } else {
      run();
      setInterval(run, 16000);
    }
  }

  /* ---------- Showcase (real renders) ---------- */
  var sc = $("[data-showcase]");
  (C.showcase || []).forEach(function (r) {
    var el = document.createElement("figure");
    el.className = "reel";
    el.innerHTML =
      '<div class="reel-phone">' +
        '<video muted loop playsinline preload="none" poster="' + esc(r.poster) + '" aria-label="' + esc(r.style) + ' style sample video">' +
          '<source src="' + esc(r.video) + '" type="video/mp4"></video>' +
        '<div class="reel-ui" aria-hidden="true"><div class="top"><span>Reels</span></div></div>' +
      '</div>' +
      '<figcaption class="reel-meta"><span>Style</span><code>' + esc(r.style) + '</code></figcaption>';
    sc.appendChild(el);
  });
  if ("IntersectionObserver" in window) {
    var vio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { var v = e.target; if (e.isIntersecting && !reduceMotion) v.play().catch(function () {}); else v.pause(); });
    }, { threshold: 0.35 });
    $$("video", sc).forEach(function (v) { vio.observe(v); });
  }

  /* ---------- 49 styles grid ---------- */
  var grid = $("[data-styles-grid]");
  if (grid && C.styles) {
    var title = function (slug) { return slug.split("-").map(function (w) { return /^(3d|rpg|ui)$/i.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1); }).join(" "); };
    grid.innerHTML = C.styles.map(function (slug) {
      return '<li><img src="' + esc(C.styleImgBase + slug + ".webp") + '" alt="" loading="lazy" decoding="async" width="180" height="320"><span>' + esc(title(slug)) + "</span></li>";
    }).join("");
    var more = $("[data-styles-more]");
    if (more) more.addEventListener("click", function () {
      var open = grid.classList.toggle("open");
      more.setAttribute("aria-expanded", open ? "true" : "false");
      more.textContent = open ? "Show fewer styles" : "See all " + C.styles.length + " styles";
    });
  }

  /* ---------- Prompt chips marquee ---------- */
  function chipRow(list) { var h = list.map(function (c) { return "<span>" + esc(c) + "</span>"; }).join(""); return h + h; }
  var chips = C.promptChips || [];
  var half = Math.ceil(chips.length / 2);
  $("[data-chips]").innerHTML = chipRow(chips.slice(0, half));
  $("[data-chips-2]").innerHTML = chipRow(chips.slice(half));
  // Duplicated half is decorative only
  $$(".marquee-row").forEach(function (row) {
    var spans = $$("span", row);
    spans.slice(spans.length / 2).forEach(function (s) { s.setAttribute("aria-hidden", "true"); });
  });

  /* ---------- Included tree ---------- */
  $("[data-included]").innerHTML = (C.included || []).map(function (f, i) {
    return '<li><span class="folder" aria-hidden="true"></span><span class="fname">' + String(i + 1).padStart(2, "0") + "_" + esc(f.name) +
      '</span><span class="fdesc">' + esc(f.desc) + '</span><span class="ftag">' + esc(f.tag) + "</span></li>";
  }).join("");

  /* ---------- Bonuses (only real ones) ---------- */
  if (C.bonuses && C.bonuses.length) {
    $("[data-bonus-section]").hidden = false;
    $("[data-bonuses]").innerHTML = C.bonuses.map(function (b) {
      return '<article class="card"><h3>' + esc(b.title) + "</h3><p>" + esc(b.desc) + "</p>" +
        (b.value ? '<p class="micro"><s>' + esc(b.value) + "</s> FREE</p>" : "") + "</article>";
    }).join("");
  }

  /* ---------- Tutorial video ---------- */
  var tutBox = $("[data-tutorial]");
  if (C.tutorialVideo && tutBox) {
    if (/youtube\.com|youtu\.be/.test(C.tutorialVideo)) {
      tutBox.innerHTML = mediaEmbed(C.tutorialVideo, "AI Video Studio installation tutorial");
    } else {
      // Same player as the hero demo: poster + big play button + "Watch with sound · m:ss".
      tutBox.innerHTML =
        '<div class="demo-stage" style="margin:0;aspect-ratio:16/9">' +
          '<video class="hero-video" preload="metadata" playsinline' + (C.tutorialPoster ? ' poster="' + esc(C.tutorialPoster) + '"' : "") + '>' +
            '<source src="' + esc(C.tutorialVideo) + '" type="video/mp4"></video>' +
          '<button type="button" class="play-big" aria-label="Play setup tutorial with sound"><svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></button>' +
          '<button type="button" class="sound-pill"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg><span>Watch with sound<span data-pill-dur></span></span></button>' +
        '</div>';
      var tutStage = $(".demo-stage", tutBox);
      var tv = $(".hero-video", tutStage);
      tv.addEventListener("loadedmetadata", function () {
        var t = Math.round(tv.duration || 0);
        $("[data-pill-dur]", tutStage).textContent = " · " + Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0");
      });
      var tutStart = function () {
        tutStage.classList.add("playing");
        tv.muted = false; tv.controls = true;
        tv.play().catch(function () { tv.muted = true; tv.play().catch(function () {}); });
      };
      $(".play-big", tutStage).addEventListener("click", tutStart);
      $(".sound-pill", tutStage).addEventListener("click", tutStart);
    }
  }

  /* ---------- Requirements ---------- */
  var reqList = $("[data-requirements]");
  if (reqList) reqList.innerHTML = (C.requirements || []).map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("");

  /* ---------- FAQ (native details, one open at a time) ---------- */
  var faq = $("[data-faq]");
  faq.innerHTML = (C.faq || []).map(function (f) {
    return '<details name="gx-faq"><summary>' + esc(f.q) + '</summary><div class="ans"><p>' + esc(f.a) + "</p></div></details>";
  }).join("");
  $$("details", faq).forEach(function (d) {
    d.addEventListener("toggle", function () {
      if (!d.open) return;
      $$("details", faq).forEach(function (o) { if (o !== d) o.open = false; });
      if (!reduceMotion && d.animate) {
        var a = $(".ans", d);
        a.animate([{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: "ease-out" });
      }
    });
  });

  /* ---------- Footer ---------- */
  $("[data-footer-links]").innerHTML = (C.footerLinks || []).map(function (l) {
    return '<a href="' + esc(l.href) + '">' + esc(l.label) + "</a>";
  }).join("");

  /* ---------- Scroll reveal ---------- */
  if ("IntersectionObserver" in window && !reduceMotion) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    $$(".reveal").forEach(function (el) { io.observe(el); });
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- Sticky purchase bar ---------- */
  var sticky = $("[data-sticky]");
  var stickyBtn = $(".sticky-btn", sticky);
  var hero = $(".hero-copy .cta-row");
  var pricing = $("#pricing");
  var heroGone = false, pricingVisible = false;
  function syncSticky() {
    var show = heroGone && !pricingVisible;
    sticky.classList.toggle("show", show);
    sticky.setAttribute("aria-hidden", show ? "false" : "true");
    stickyBtn.tabIndex = show ? 0 : -1;
  }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { heroGone = !es[0].isIntersecting && es[0].boundingClientRect.top < 0; syncSticky(); }).observe(hero);
    new IntersectionObserver(function (es) { pricingVisible = es[0].isIntersecting; syncSticky(); }, { rootMargin: "-30% 0px -30% 0px" }).observe(pricing);
  }
})();
