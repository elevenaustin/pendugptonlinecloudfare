/* GrowthX Tech AI Video Studio · v2 page script.
 * Reads window.GX_CONFIG (studio-config.js) and window.GX_SHOWCASE (studio-showcase-config.js).
 * Buy buttons are plain links to the existing order page (order.html), which owns the
 * Razorpay flow and validates coupons server-side. Nothing here talks to the payment gateway.
 */
(function () {
  "use strict";
  var C = window.GX_CONFIG || {}, S = window.GX_SHOWCASE || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var RM = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var SAVE = !!(navigator.connection && navigator.connection.saveData);
  var setAll = function (sel, txt) { $$(sel).forEach(function (e) { e.textContent = txt; }); };
  function safe(fn) { try { fn(); } catch (e) { if (window.console) console.error("[gx-v2]", e); } }

  var I = {
    play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>',
    mute: '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.6 3 2.7-2.7-1.4-1.4-2.7 2.7-2.7-2.7-1.4 1.4 2.7 2.7-2.7 2.7 1.4 1.4 2.7-2.7 2.7 2.7 1.4-1.4z"/></svg>',
    snd: '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>',
    folder: '<svg class="fi" viewBox="0 0 24 24"><path d="M10 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-8z"/></svg>',
    gift: '<svg class="fi" viewBox="0 0 24 24"><path d="M20 7h-2.2A3 3 0 0 0 12 3.8 3 3 0 0 0 6.2 7H4a1 1 0 0 0-1 1v3h18V8a1 1 0 0 0-1-1zM9 7a1 1 0 1 1 1-1v1zm5 0V6a1 1 0 1 1 1 1zM4 13v7a1 1 0 0 0 1 1h6v-8zm9 8h6a1 1 0 0 0 1-1v-7h-7z"/></svg>',
    car: '<svg class="car" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6-1.4-1.4 4.6-4.6-4.6-4.6z"/></svg>',
    video: '<svg viewBox="0 0 24 24"><path d="M17 10.5V7a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3.5l4 4v-11z"/></svg>',
    doc: '<svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zm-1 7V3.5L18.5 9zM8 13h8v2H8zm0 4h8v2H8z"/></svg>'
  };

  /* ---------------- Price & product (real configured price) ---------------- */
  function applyProduct(p) {
    if (!p) return;
    if (p.price && p.price.display) setAll("[data-price]", p.price.display);
    initPriceExtras(p.price && p.price.paise);
    if (p.licence) {
      if (p.licence.devices) setAll("[data-lic-devices]", p.licence.devices);
      if (p.licence.offlineDays) setAll("[data-lic-offline]", p.licence.offlineDays);
    }
    if (p.available === false) $$("[data-buy]").forEach(function (b) { b.setAttribute("aria-disabled", "true"); b.textContent = "Currently unavailable"; });
  }
  function loadProduct() {
    if (C.fallbackDisplay) setAll("[data-price]", C.fallbackDisplay);
    initPriceExtras(null);
    if (C.licence) { setAll("[data-lic-devices]", C.licence.devices || 1); setAll("[data-lic-offline]", C.licence.offlineDays || 7); }
    var api = C.api || {};
    if (!api.base || !api.endpoints || !api.endpoints.product) return;
    var url = api.base + api.endpoints.product + "?slug=" + encodeURIComponent(api.productSlug || "ai-video-studio");
    fetch(url, { headers: { accept: "application/json" } }).then(function (r) { return r.ok ? r.json() : null; }).then(applyProduct).catch(function () {});
  }
  function initPriceExtras(paise) {
    var was = C.compareAtDisplay;
    if (was) {
      $$("[data-compare]").forEach(function (e) { e.textContent = was; e.hidden = false; });
      setAll("[data-pc-main]", was);
      var wasN = parseFloat(String(was).replace(/[^\d.]/g, "")), nowN = paise ? paise / 100 : parseFloat(String(C.fallbackDisplay || "").replace(/[^\d.]/g, ""));
      if (wasN > nowN && nowN > 0) setAll("[data-price-badge]", Math.round((1 - nowN / wasN) * 100) + "% off · One-time payment");
    }
    var r = S.rating; // { value: 4.9, label: "from 120 buyers" } — real data only
    var proof = $("[data-proof]");
    if (proof && r && r.value && r.label) {
      var avs = (r.avatars || []).slice(0, 3).map(function (u) { return '<img src="' + esc(u) + '" alt="" width="34" height="34" loading="lazy">'; }).join("");
      proof.classList.add("rated");
      proof.innerHTML = (avs ? '<span class="av">' + avs + "</span>" : "") + '<span class="rate-t"><b>' + esc(r.value) + "<small>/5</small><i>★★★★★</i></b><span>" + esc(r.label) + "</span></span>";
    }
  }
  function wireBuy() {
    var href = (C.links && C.links.order) || "/order.html";
    $$("[data-buy]").forEach(function (a) { a.setAttribute("href", href); });
  }

  /* ---------------- Offer (genuine only) ---------------- */
  function offerState() {
    if (!C.promoCode || !C.promoPercent) return null;
    var end = C.offerEndsAt ? new Date(C.offerEndsAt) : null;
    if (end && (isNaN(end) || end <= new Date())) return null;
    return { code: C.promoCode, pct: C.promoPercent, end: end };
  }
  function initOffer() {
    var o = offerState(); if (!o) return;
    setAll("[data-offer-code]", o.code);
    setAll("[data-offer-ribbon]", C.promoRibbon || ("Flat " + o.pct + "% off"));
    $$("[data-offer],[data-offer-inline]").forEach(function (e) { e.hidden = false; });
    if (o.end) {
      var t = $("[data-timer]"); t.hidden = false;
      var fin = $("[data-final-cd]"); if (fin) fin.hidden = false;
      var pad = function (n) { return (n < 10 ? "0" : "") + n; };
      (function tick() {
        var left = o.end - new Date();
        if (left <= 0) { $$("[data-offer],[data-offer-inline],[data-final-cd]").forEach(function (e) { e.hidden = true; }); return; }
        var s = Math.floor(left / 1000), d = Math.floor(s / 86400);
        var box = $('[data-tbox="d"]'); if (box) { box.hidden = d === 0; t.classList.toggle("no-d", d === 0); }
        $('[data-t="d"]').textContent = pad(d); $('[data-t="h"]').textContent = pad(Math.floor(s / 3600) % 24);
        $('[data-t="m"]').textContent = pad(Math.floor(s / 60) % 60); $('[data-t="s"]').textContent = pad(s % 60);
        var ct = $("[data-cd-text]"); if (ct) ct.textContent = (d ? d + "d " : "") + pad(Math.floor(s / 3600) % 24) + ":" + pad(Math.floor(s / 60) % 60) + ":" + pad(s % 60);
        setTimeout(tick, 1000);
      })();
    }
    $$("[data-copy]").forEach(function (b) {
      b.addEventListener("click", function () {
        var lab = $("span", b);
        var done = function (ok) { b.classList.toggle("done", ok); lab.textContent = ok ? "Copied!" : o.code; setTimeout(function () { b.classList.remove("done"); lab.textContent = "Copy code"; }, 2200); };
        var fb = function () { var ta = document.createElement("textarea"); ta.value = o.code; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(ta); ta.select(); var ok = false; try { ok = document.execCommand("copy"); } catch (e) {} ta.remove(); done(ok); };
        if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(o.code).then(function () { done(true); }, fb); else fb();
      });
    });
  }

  /* ---------------- Video players ---------------- */
  var players = [];
  function playerMarkup(el) {
    var auto = el.dataset.mode === "auto";
    el.innerHTML =
      (el.dataset.poster ? '<img class="poster" src="' + esc(el.dataset.poster) + '" alt="" loading="lazy" decoding="async">' : "") +
      '<video playsinline ' + (auto ? "muted loop " : "") + 'preload="none" aria-label="' + esc(el.dataset.label || "Video") + '"' + (el.dataset.poster ? ' poster="' + esc(el.dataset.poster) + '"' : "") + "></video>" +
      '<button type="button" class="pl-big" aria-label="Play ' + esc(el.dataset.label || "video") + ' with sound">' + I.play + "</button>" +
      '<div class="pl-bar"><button type="button" class="pl-pill" data-a="snd"><i>' + I.mute + '</i><span>' + (auto ? "Tap for sound" : "Watch with sound") + '</span></button><span class="pl-sp"></span>' +
      '<button type="button" class="pl-pill pl-ico" data-a="tog" aria-label="Play">' + I.play + "</button></div><div class=\"pl-prog\"></div>";
  }
  function initPlayer(el) {
    playerMarkup(el);
    var v = $("video", el), auto = el.dataset.mode === "auto";
    var p = { el: el, v: v, auto: auto && !RM && !SAVE, loaded: false };
    players.push(p);
    function load() { if (!p.loaded) { p.loaded = true; v.src = el.dataset.src; } }
    p.load = load;
    function sync() {
      var on = !v.paused;
      el.classList.toggle("playing", on); if (on || v.currentTime > 0) el.classList.add("started");
      var t = $('[data-a="tog"]', el); t.innerHTML = on ? I.pause : I.play; t.setAttribute("aria-label", on ? "Pause" : "Play");
      var s = $('[data-a="snd"]', el);
      var audible = !v.muted && !v.paused;
      $("i", s).innerHTML = audible ? I.snd : I.mute;
      $("span", s).textContent = audible ? "Sound on" : (auto ? "Tap for sound" : "Watch with sound" + (el.dataset.dur ? " · " + el.dataset.dur : ""));
      s.setAttribute("aria-label", audible ? "Mute" : "Play with sound");
    }
    p.sync = sync;
    function play(withSound) {
      load();
      if (withSound) { others(p); v.muted = false; }
      var r = v.play();
      if (r && r.catch) r.catch(function () {
        // Browser refused playback with sound: fall back to muted playback so the UI never lies.
        if (!v.muted) { v.muted = true; var r2 = v.play(); if (r2 && r2.catch) r2.catch(function () {}); }
        sync();
      });
    }
    p.play = play;
    $(".pl-big", el).addEventListener("click", function () { play(true); });
    if (el.hasAttribute("data-nobig")) {
      // Whole frame is the play target (the poster has its own play mark).
      el.addEventListener("click", function (e) { if (!e.target.closest(".pl-bar") && e.target !== v && v.paused) play(true); });
    }
    $('[data-a="tog"]', el).addEventListener("click", function () { if (v.paused) play(false); else v.pause(); });
    $('[data-a="snd"]', el).addEventListener("click", function () {
      if (v.muted || v.paused) { if (auto && v.muted) v.currentTime = 0; play(true); } else { v.muted = true; }
      sync();
    });
    v.addEventListener("click", function () { if (v.paused) play(!auto); else v.pause(); });
    ["play", "pause", "volumechange", "ended"].forEach(function (ev) { v.addEventListener(ev, sync); });
    var bar = $(".pl-prog", el);
    v.addEventListener("timeupdate", function () { if (v.duration) bar.style.width = (v.currentTime / v.duration * 100) + "%"; });
    v.addEventListener("loadedmetadata", function () {
      if (el.dataset.key && isFinite(v.duration)) { var s = Math.round(v.duration), d = Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + (s % 60); setAll('[data-dur-for="' + el.dataset.key + '"]', d); el.dataset.dur = d; sync(); }
    });
    sync();
    if (io) io.observe(el); else load();
  }
  function others(cur) { players.forEach(function (p) { if (p !== cur && !p.v.muted) { p.v.muted = true; if (!p.auto) p.v.pause(); p.sync(); } }); }
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var p = players.filter(function (x) { return x.el === e.target; })[0]; if (!p) return;
      var vis = e.intersectionRatio >= 0.5;
      if (p.auto) {
        if (e.isIntersecting) p.load();
        if (vis && p.v.paused && p.v.muted) p.play(false);
        else if (!vis && !p.v.paused) { p.v.pause(); p.v.muted = true; p.sync(); }
      } else if (!e.isIntersecting && !p.v.paused) { p.v.pause(); p.sync(); }
    });
  }, { threshold: [0, 0.5], rootMargin: "250px 0px" }) : null;

  /* ---------------- Sections from config ---------------- */
  function renderReels() {
    var host = $("[data-reels]"); if (!host) return;
    var cards = (S.cards || []).filter(function (c) { return c && c.video; });
    if (!cards.length) { $("#showcase").hidden = true; return; }
    host.innerHTML = cards.map(function (c, i) {
      var ok = c.verified === true;
      var stats = ok && (c.views || c.followers) ? '<div class="reel-stats"><div><b>' + esc(c.views || "") + '</b><span>Views</span></div>' + (c.followers ? '<div style="text-align:right"><b style="font-size:22px">' + esc(c.followers) + '</b><span>Followers</span></div>' : "") + "</div>" : "";
      var badge = ok && c.badge ? '<span class="chip">↗ ' + esc(c.badge) + "</span>" : "";
      return '<article class="card lift reel reveal" style="--d:' + (i * 0.08) + 's">' + stats + badge +
        '<div class="player" data-player data-mode="auto" data-src="' + esc(c.video) + '" data-poster="' + esc(c.poster || "") + '" data-label="' + esc(c.title) + '"></div>' +
        "<div>" + (ok && c.handle ? '<span class="eyebrow">' + esc(c.handle) + "</span>" : "") + "<h3>" + esc(c.title) + "</h3><p>" + esc(c.desc) + "</p></div></article>";
    }).join("");
  }
  function renderGallery() {
    var host = $("[data-gallery]"); if (!host) return;
    var g = (S.gallery || []).filter(function (x) { return x && x.video; });
    if (!g.length) { $("#gallery").hidden = true; return; }
    host.innerHTML = g.map(function (x, i) {
      var tags = [x.lang, x.category].filter(Boolean).map(function (t) { return '<span class="chip">' + esc(t) + "</span>"; }).join("");
      return '<div class="ph-wrap reveal" style="--d:' + ((i % 3) * 0.08) + 's"><div class="phone"><span class="notch" aria-hidden="true"></span><div class="ph-top" aria-hidden="true"><span>Reels</span><span>' + esc(x.style) + "</span></div>" +
        '<div class="player" data-player data-mode="auto" data-src="' + esc(x.video) + '" data-poster="' + esc(x.poster || "") + '" data-label="' + esc(x.style) + ' style sample"></div></div>' +
        '<div class="ph-meta">' + (x.prompt ? "<span>Prompt</span><code>" + esc(x.prompt) + "</code>" : "<span>Style</span><code>" + esc(x.style) + "</code>") + '<div class="tags">' + tags + "</div></div></div>";
    }).join("");
    var step = function (d) { var w = host.firstElementChild ? host.firstElementChild.getBoundingClientRect().width + 18 : 300; host.scrollBy({ left: d * w, behavior: RM ? "auto" : "smooth" }); };
    $$("[data-gal]").forEach(function (b) { b.addEventListener("click", function () { step(+b.dataset.gal); }); });
    host.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") { e.preventDefault(); step(1); } if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); } });
  }
  function styleList() { return (C.styles || []).filter(Boolean); }
  function prettyStyle(n) { return String(n).replace(/-/g, " "); }
  function styleImg(n) { return (C.styleImgBase || "/assets/img/styles/") + encodeURIComponent(n) + ".webp"; }
  function renderStylesWall() {
    var host = $("[data-styles-wall]"), list = styleList(); if (!host || !list.length) return;
    setAll("[data-styles-count]", list.length);
    var first = innerWidth < 640 ? 9 : 18;
    var tile = function (n) { return '<figure class="sw"><img src="' + esc(styleImg(n)) + '" alt="' + esc(prettyStyle(n)) + ' style preview" loading="lazy" decoding="async" width="112" height="199"><span>' + esc(prettyStyle(n)) + "</span></figure>"; };
    host.innerHTML = list.slice(0, first).map(tile).join("");
    if (list.length > first) {
      var more = document.createElement("div"); more.className = "sw-more";
      more.innerHTML = '<button type="button" class="btn btn-g" aria-expanded="false">Show all ' + list.length + " styles</button>";
      host.after(more);
      $("button", more).addEventListener("click", function () { host.insertAdjacentHTML("beforeend", list.slice(first).map(tile).join("")); more.remove(); });
    }
  }
  function renderTree() {
    var host = $("[data-tree]"); if (!host) return;
    var mods = (S.modules && S.modules.length ? S.modules : C.included) || [];
    var styles = styleList(), bonuses = C.bonuses || [], lic = C.licence || {}, req = C.requirements || [];
    var known = {
      "styles/": styles.length ? '<ul class="files">' + styles.map(function (n) { return '<li class="file"><img src="' + esc(styleImg(n)) + '" alt="" loading="lazy" width="26" height="46">' + esc(n) + "/</li>"; }).join("") + "</ul>" : "",
      "setup/": req.length ? '<ul class="files">' + req.map(function (r) { return '<li class="file"><span class="fdot"></span>' + esc(r) + "</li>"; }).join("") + "</ul>" : "",
      "licence/": '<ul class="files"><li class="file"><span class="fdot"></span>' + esc(lic.term || "Lifetime") + " licence</li><li class=\"file\"><span class=\"fdot\"></span>" + esc(lic.devices || 1) + " device</li><li class=\"file\"><span class=\"fdot\"></span>" + esc(lic.offlineDays || 7) + " days offline</li></ul>"
    };
    var row = function (m, extra, cls) {
      var body = extra || known[m.name] || "";
      return '<div class="fold' + (cls ? " " + cls : "") + '">' +
        '<button type="button" class="fold-h"' + (body ? ' aria-expanded="false"' : " disabled") + ">" + (cls === "bonus" ? I.gift : I.folder) + "<b>" + esc(m.name) + '</b><span class="d">' + esc(m.desc) + '</span><span class="chip">' + esc(m.tag) + "</span>" + (body ? I.car : "<span></span>") + "</button>" +
        (body ? '<div class="fold-b"><div>' + body + "</div></div>" : "") + "</div>";
    };
    var html = mods.map(function (m) { return row(m); }).join("");
    if (bonuses.length) html += row({ name: "bonus/", desc: bonuses.map(function (b) { return b.title; }).join(" + "), tag: "FREE" }, '<ul class="files">' + bonuses.map(function (b) { return '<li class="file"><span class="fdot"></span>' + esc(b.title) + "</li>"; }).join("") + "</ul>", "bonus");
    host.innerHTML = html;
    var c = $("[data-folder-count]"); if (c) c.textContent = (mods.length + (bonuses.length ? 1 : 0)) + " folders";
    $$(".fold-h[aria-expanded]", host).forEach(function (b) {
      b.addEventListener("click", function () { var f = b.parentElement, o = !f.classList.contains("open"); f.classList.toggle("open", o); b.setAttribute("aria-expanded", o); });
    });
  }
  function renderBonuses() {
    var host = $("[data-bonuses]"), b = C.bonuses || []; if (!host) return;
    if (!b.length) { $("#bonuses").hidden = true; $$("[data-bonus-li]").forEach(function (e) { e.remove(); }); return; }
    var ic = [I.video, I.doc];
    var vals = (host.getAttribute("data-values") || "").split(",").map(function (s) { return s.trim(); });
    var num = function (s) { return parseFloat(String(s || "").replace(/[^\d.]/g, "")) || 0; };
    var total = vals.slice(0, b.length).reduce(function (a, s) { return a + num(s); }, 0);
    var line = $("[data-bonus-total-line]");
    if (line) line.textContent = b.length + " bonuses" + (total ? " worth ₹" + total.toLocaleString("en-IN") : "");
    var split = function (t) { var w = String(t).split(" "); if (w.length < 3) return esc(t); var k = Math.ceil(w.length / 2); return esc(w.slice(0, k).join(" ")) + " <em>" + esc(w.slice(k).join(" ")) + "</em>"; };
    host.innerHTML = b.map(function (x, i) { return '<article class="card lift bon reveal" style="--d:' + (i * 0.08) + 's"><div class="bon-i">' + (ic[i] || I.doc) + "</div><h3>" + split(x.title) + "</h3><p>" + esc(x.desc) + '</p><div class="bon-val">' + (vals[i] ? "<s>" + esc(vals[i]) + "</s>" : "") + "<b>FREE</b></div></article>"; }).join("");
    $$("[data-bonus-li]").forEach(function (e) { e.textContent = b.map(function (x) { return x.title; }).join(" + "); });
  }
  function renderReviews() {
    var r = (S.testimonials || []).filter(function (x) { return x && x.quote && x.name; });
    var shots = (S.reviewShots || []).filter(function (x) { return x && x.src; });
    if (!r.length && !shots.length) return; // stays hidden: genuine reviews only
    if (shots.length) {
      var sh = $("[data-shots]");
      sh.innerHTML = shots.map(function (x, i) { return '<button type="button" class="shot reveal" style="--d:' + (i * 0.06) + 's" data-full="' + esc(x.src) + '"><img src="' + esc(x.src) + '" alt="' + esc(x.alt || "Customer feedback on WhatsApp") + '" loading="lazy"><span>Tap to read</span></button>'; }).join("");
      sh.hidden = false;
      var lb = $("[data-lightbox]"), lbi = $("img", lb);
      sh.addEventListener("click", function (e) { var b = e.target.closest(".shot"); if (!b) return; lbi.src = b.dataset.full; lbi.alt = $("img", b).alt; lb.hidden = false; $(".lb-x", lb).focus(); });
      var close = function () { lb.hidden = true; lbi.src = ""; };
      lb.addEventListener("click", function (e) { if (e.target === lb || e.target.closest(".lb-x")) close(); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !lb.hidden) close(); });
    }
    if (r.length) {
      var g = $("[data-reviews-grid]");
      g.innerHTML = r.map(function (x) {
        var n = Math.max(0, Math.min(5, +x.rating || 0));
        return '<figure class="card rev reveal">' + (n ? '<div class="st" aria-label="' + n + ' out of 5">' + "★★★★★".slice(0, n) + "</div>" : "") + "<blockquote>" + esc(x.quote) + '</blockquote><figcaption class="who">' + (x.avatar ? '<img src="' + esc(x.avatar) + '" alt="" loading="lazy" width="44" height="44">' : "") + "<span><b>" + esc(x.name) + "</b>" + (x.role ? "<small>" + esc(x.role) + "</small>" : "") + "</span></figcaption></figure>";
      }).join("");
      g.hidden = false;
    }
    $("[data-reviews]").hidden = false;
  }
  function renderFaq() {
    var host = $("[data-faq]"), f = (C.faq || []).filter(function (x) { return x && x.q && x.a; }); if (!host) return;
    if (!f.length) { $("#faq").hidden = true; return; }
    host.innerHTML = f.map(function (x, i) {
      return '<div class="qa reveal"><button type="button" class="qa-h" aria-expanded="false" aria-controls="qa' + i + '" id="qh' + i + '">' + esc(x.q) + '<i aria-hidden="true"></i></button><div class="qa-b" id="qa' + i + '" role="region" aria-labelledby="qh' + i + '"><div><p>' + esc(x.a) + "</p></div></div></div>";
    }).join("");
    $$(".qa-h", host).forEach(function (b) { b.addEventListener("click", function () { var q = b.parentElement, o = !q.classList.contains("open"); q.classList.toggle("open", o); b.setAttribute("aria-expanded", o); }); });
    var ld = document.createElement("script"); ld.type = "application/ld+json";
    ld.textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: f.map(function (x) { return { "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } }; }) });
    document.head.appendChild(ld);
  }
  function renderFooter() {
    var l = C.footerLinks, host = $("[data-footer-links]");
    if (host && l && l.length) host.innerHTML = l.map(function (x) { return '<a href="' + esc(x.href) + '">' + esc(x.label) + "</a>"; }).join("");
    var waUrl = C.brand && C.brand.whatsappUrl;
    var waNum = C.brand && C.brand.whatsapp;
    var mail = C.brand && C.brand.supportEmail;
    if (waUrl && waNum) $$("[data-support-email]").forEach(function (a) { a.textContent = "WhatsApp " + waNum; a.href = waUrl; a.target = "_blank"; a.rel = "noopener"; });
    else if (mail) $$("[data-support-email]").forEach(function (a) { a.textContent = mail; a.href = "mailto:" + mail; });
    setAll("[data-year]", new Date().getFullYear());
  }

  /* ---------------- Chrome: header, sticky, reveal, parallax ---------------- */
  function initChrome() {
    var hdr = $("[data-hdr]"), st = $("[data-sticky]"), stBtn = st && $("a", st), hero = $("#top");
    var hide = $$("#pricing, .final");
    var onScroll = function () {
      var y = scrollY;
      if (hdr) hdr.classList.toggle("scrolled", y > 10);
      if (st) {
        var past = hero ? hero.getBoundingClientRect().bottom < 0 : y > 600;
        var over = hide.some(function (s) { var r = s.getBoundingClientRect(); return r.top < innerHeight * 0.85 && r.bottom > 0; });
        var on = past && !over;
        if (on !== st.classList.contains("on")) { st.classList.toggle("on", on); st.setAttribute("aria-hidden", on ? "false" : "true"); if (stBtn) stBtn.tabIndex = on ? 0 : -1; }
      }
      if (!RM) { var g = $("[data-parallax]"); if (g && y < 1200) g.style.setProperty("--gy", (-10 + y * 0.02) + "%"); }
    };
    addEventListener("scroll", onScroll, { passive: true }); onScroll();
    if ("IntersectionObserver" in window && !RM) {
      var ro = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); ro.unobserve(e.target); } }); }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
      $$(".reveal").forEach(function (el) { ro.observe(el); });
    } else $$(".reveal").forEach(function (el) { el.classList.add("in"); });
    document.addEventListener("visibilitychange", function () { if (document.hidden) players.forEach(function (p) { p.v.pause(); }); });
  }

  function init() {
    safe(wireBuy); safe(loadProduct); safe(initOffer);
    safe(renderReels); safe(renderGallery); safe(renderStylesWall); safe(renderTree);
    safe(renderBonuses); safe(renderReviews); safe(renderFaq); safe(renderFooter);
    safe(function () { $$("[data-player]").forEach(initPlayer); });
    safe(initChrome);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
