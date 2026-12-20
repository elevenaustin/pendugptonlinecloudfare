/* GrowthX Tech AI Video Studio: showcase add-on.
 * Renders into mount points: <section data-gxs="offer|cards|gallery|folder|bonuses|reviews|tutorial|steps">
 * Reads window.GX_CONFIG (existing) and window.GX_SHOWCASE (studio-showcase-config.js).
 * Never touches studio-checkout.js: every buy button forwards a click to the page's own
 * existing [data-buy] button, so Razorpay and the guest checkout flow stay exactly as they are.
 */
(function () {
  "use strict";
  var C = window.GX_CONFIG || {};
  var S = window.GX_SHOWCASE || {};
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var esc = function (v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var saveData = !!(navigator.connection && navigator.connection.saveData);
  var productName = (C.brand && C.brand.fullName) || "GrowthX Tech AI Video Studio";

  var I = {
    play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>',
    muted: '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.6 3 2.7-2.7-1.4-1.4-2.7 2.7-2.7-2.7-1.4 1.4 2.7 2.7-2.7 2.7 1.4 1.4 2.7-2.7 2.7 2.7 1.4-1.4z"/></svg>',
    sound: '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>',
    folder: '<svg viewBox="0 0 24 24"><path d="M10 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-8z"/></svg>',
    gift: '<svg viewBox="0 0 24 24"><path d="M20 7h-2.2A3 3 0 0 0 12 3.8 3 3 0 0 0 6.2 7H4a1 1 0 0 0-1 1v3h18V8a1 1 0 0 0-1-1zM9 7a1 1 0 1 1 1-1v1zm5 0V6a1 1 0 1 1 1 1zM4 13v7a1 1 0 0 0 1 1h6v-8zm9 8h6a1 1 0 0 0 1-1v-7h-7z"/></svg>',
    video: '<svg viewBox="0 0 24 24"><path d="M17 10.5V7a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3.5l4 4v-11z"/></svg>',
    doc: '<svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zm-1 7V3.5L18.5 9zM8 13h8v2H8zm0 4h8v2H8z"/></svg>',
    copy: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M16 1H4a2 2 0 0 0-2 2v14h2V3h12zm3 4H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm0 16H8V7h11z"/></svg>'
  };

  /* ---------- Buy: forward to the existing checkout ---------- */
  function buy() {
    var native = $("#pricing [data-buy]") || $("[data-buy]:not([data-gxs-buy])");
    if (native) { native.click(); return; }
    var p = $("#pricing");
    if (p) p.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-gxs-buy]");
    if (b) { e.preventDefault(); buy(); }
  });

  function priceText() {
    var el = $("[data-price]") || $("#pricing .price-amount") || $("#pricing .price");
    var t = el && el.textContent.trim();
    return t && /₹\s?[\d,]+/.test(t) ? t.match(/₹\s?[\d,]+/)[0] : (C.fallbackDisplay || "");
  }
  function ctaHtml(note) {
    return '<div class="gxs-cta"><button class="gxs-btn" type="button" data-gxs-buy>Get AI Video Studio · <span data-gxs-price>' + esc(priceText()) + '</span></button>' +
      (note ? "<small>" + esc(note) + "</small>" : "") + "</div>";
  }
  function head(kicker, title, sub) {
    return '<div class="gxs-head gxs-reveal"><span class="gxs-kicker">' + esc(kicker) + '</span><h2 class="gxs-h2">' + title + "</h2>" + (sub ? '<p class="gxs-sub">' + esc(sub) + "</p>" : "") + "</div>";
  }

  /* ---------- Offer ---------- */
  function offerEnd() {
    if (!C.offerEndsAt) return null;
    var d = new Date(C.offerEndsAt);
    return isNaN(d) || d <= new Date() ? null : d;
  }
  function offerActive() { return !!(C.promoCode && C.promoPercent) && (!C.offerEndsAt || !!offerEnd()); }

  function renderOffer(m) {
    if (!offerActive()) { m.hidden = true; return; }
    var end = offerEnd();
    m.innerHTML = '<div class="gxs-wrap"><div class="gxs-offer gxs-reveal">' +
      '<div class="gxs-ribbon">' + esc(C.promoRibbon || ("Flat " + C.promoPercent + "% off")) + "</div>" +
      '<div class="gxs-code"><b>' + esc(C.promoCode) + '</b><button type="button" class="gxs-copy" data-gxs-copy>' + I.copy + "<span>Copy code</span></button></div>" +
      '<p class="gxs-note">' + esc(S.offerNote || ("Apply it at checkout for an extra " + C.promoPercent + "% off.")) + "</p>" +
      '<div class="gxs-timer" data-gxs-timer ' + (end ? "" : "hidden") + ' role="timer" aria-label="Time left in this offer">' +
      cell("d", "Days") + '<span class="gxs-colon">:</span>' + cell("h", "Hours") + '<span class="gxs-colon">:</span>' + cell("m", "Minutes") +
      "</div></div></div>";
    function cell(k, l) { return '<div class="gxs-tcell"><b data-t="' + k + '">00</b><span>' + l + "</span></div>"; }
    if (end) tick(m, end);
  }
  function tick(m, end) {
    var pad = function (n) { return (n < 10 ? "0" : "") + n; };
    (function run() {
      var left = end - new Date();
      if (left <= 0) { m.hidden = true; $$("[data-gxs-offer]").forEach(function (x) { x.hidden = true; }); return; }
      var mins = Math.floor(left / 60000);
      $('[data-t="d"]', m).textContent = pad(Math.floor(mins / 1440));
      $('[data-t="h"]', m).textContent = pad(Math.floor(mins / 60) % 24);
      $('[data-t="m"]', m).textContent = pad(mins % 60);
      setTimeout(run, 1000);
    })();
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-gxs-copy]");
    if (!b) return;
    var code = C.promoCode || "";
    var done = function (ok) {
      b.classList.toggle("is-done", ok);
      $("span", b).textContent = ok ? "Copied!" : "Copy failed: " + code;
      setTimeout(function () { b.classList.remove("is-done"); $("span", b).textContent = "Copy code"; }, 2200);
    };
    var fallback = function () {
      var t = document.createElement("textarea");
      t.value = code; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0";
      document.body.appendChild(t); t.select();
      var ok = false; try { ok = document.execCommand("copy"); } catch (x) {}
      t.remove(); done(ok);
    };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(code).then(function () { done(true); }, fallback);
    else fallback();
  });

  /* ---------- Video player (shared) ---------- */
  var players = [];
  function playerHtml(v, opts) {
    opts = opts || {};
    return '<div class="gxs-media" data-gxs-player' + (opts.auto ? ' data-auto="1"' : "") + ">" +
      '<video playsinline muted loop preload="none" poster="' + esc(v.poster || "") + '" data-src="' + esc(v.video) + '" aria-label="' + esc(v.label || "Sample video") + '"></video>' +
      '<button type="button" class="gxs-bigplay" aria-label="Play">' + I.play + "</button>" +
      '<div class="gxs-ctrl">' +
      '<button type="button" class="gxs-pill" data-act="sound"><i>' + I.muted + "</i><span>Tap for sound</span></button>" +
      '<span class="gxs-spacer"></span>' +
      '<button type="button" class="gxs-pill gxs-icon" data-act="toggle" aria-label="Play">' + I.play + "</button>" +
      "</div><div class=\"gxs-progress\"></div></div>";
  }
  function load(v) { if (!v.src && v.dataset.src) { v.src = v.dataset.src; v.preload = "metadata"; } }
  function sync(p) {
    var v = p.v, playing = !v.paused;
    p.el.classList.toggle("is-playing", playing);
    var t = $('[data-act="toggle"]', p.el);
    t.innerHTML = playing ? I.pause : I.play; t.setAttribute("aria-label", playing ? "Pause" : "Play");
    var s = $('[data-act="sound"]', p.el);
    $("i", s).innerHTML = v.muted ? I.muted : I.sound;
    $("span", s).textContent = v.muted ? "Tap for sound" : "Sound on";
    s.setAttribute("aria-label", v.muted ? "Unmute" : "Mute");
  }
  function muteOthers(cur) { players.forEach(function (p) { if (p !== cur && !p.v.muted) { p.v.muted = true; if (!p.auto) p.v.pause(); sync(p); } }); }
  function safePlay(p) { load(p.v); var r = p.v.play(); if (r && r.catch) r.catch(function () { sync(p); }); }

  function initPlayer(el) {
    var v = $("video", el), p = { el: el, v: v, auto: el.dataset.auto === "1" && !reduceMotion && !saveData, inView: false };
    players.push(p);
    $(".gxs-bigplay", el).addEventListener("click", function () { muteOthers(p); safePlay(p); });
    $('[data-act="toggle"]', el).addEventListener("click", function () { if (v.paused) safePlay(p); else v.pause(); });
    $('[data-act="sound"]', el).addEventListener("click", function () {
      if (v.muted) { muteOthers(p); v.muted = false; if (v.paused || v.currentTime > 0.5) { v.currentTime = 0; } safePlay(p); }
      else { v.muted = true; }
      sync(p);
    });
    v.addEventListener("click", function () { if (v.paused) safePlay(p); else v.pause(); });
    ["play", "pause", "volumechange"].forEach(function (ev) { v.addEventListener(ev, function () { sync(p); }); });
    var bar = $(".gxs-progress", el);
    v.addEventListener("timeupdate", function () { if (v.duration) bar.style.width = (v.currentTime / v.duration * 100) + "%"; });
    sync(p);
    return p;
  }
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      var p = players.filter(function (x) { return x.el === en.target; })[0];
      if (!p) return;
      p.inView = en.intersectionRatio >= 0.55;
      if (en.isIntersecting) load(p.v);
      if (p.auto && p.inView && p.v.paused && p.v.muted) safePlay(p);
      if (!p.inView && !p.v.paused) { if (!p.v.muted) { p.v.muted = true; } p.v.pause(); }
    });
  }, { threshold: [0, 0.55], rootMargin: "200px 0px" }) : null;
  function wirePlayers(root) { $$("[data-gxs-player]", root).forEach(function (el) { initPlayer(el); if (io) io.observe(el); else load($("video", el)); }); }

  /* ---------- Sections ---------- */
  function renderCards(m) {
    var cards = (S.cards || []).filter(function (c) { return c && c.video; });
    if (!cards.length) { m.hidden = true; return; }
    m.innerHTML = '<div class="gxs-wrap">' + head("Made with AI Video Studio", "Real videos. <em>One prompt each.</em>", "Every frame below was rendered by Claude Code with AI Video Studio. Tap any video for sound.") +
      '<div class="gxs-cards">' + cards.map(function (c) {
        var ok = c.verified === true;
        var stats = ok && (c.views || c.followers) ? '<div class="gxs-stats"><div><b>' + esc(c.views || "") + "</b><span>Views</span></div>" +
          (c.followers ? '<div style="text-align:right"><b style="font-size:22px">' + esc(c.followers) + "</b><span>Followers</span></div>" : "") + "</div>" : "";
        var badge = ok && c.badge ? '<span class="gxs-badge">↗ ' + esc(c.badge) + "</span>" : "";
        var handle = ok && c.handle ? '<div class="gxs-handle">' + esc(c.handle) + "</div>" : "";
        return '<article class="gxs-card gxs-reveal">' + stats + badge + playerHtml({ video: c.video, poster: c.poster, label: c.title }, { auto: true }) +
          "<div>" + handle + "<h3>" + esc(c.title) + "</h3><p>" + esc(c.desc) + "</p></div></article>";
      }).join("") + "</div>" + ctaHtml() + "</div>";
    wirePlayers(m);
  }

  function renderGallery(m) {
    var g = (S.gallery || []).filter(function (x) { return x && x.video; });
    if (!g.length) { m.hidden = true; return; }
    m.innerHTML = '<div class="gxs-wrap">' + head("Any niche. Any language.", "Built for <em>vertical video.</em>", "Each phone below plays a real render from one of the 49 styles.") +
      '<div class="gxs-rail" tabindex="0" aria-label="Sample reels">' + g.map(function (x) {
        var tags = [x.lang, x.category, x.style].filter(Boolean).map(function (t) { return '<span class="gxs-tag">' + esc(t) + "</span>"; }).join("");
        return '<div class="gxs-phone-wrap gxs-reveal"><div class="gxs-phone"><span class="gxs-notch"></span>' +
          '<div class="gxs-ig-top" aria-hidden="true"><span>Reels</span><span>' + esc(x.style) + "</span></div>" +
          playerHtml({ video: x.video, poster: x.poster, label: x.style + " sample" }, { auto: true }) + "</div>" +
          '<div class="gxs-prompt">' + (x.prompt ? "<span>Prompt</span><code>" + esc(x.prompt) + "</code>" : "<span>Style</span><code>" + esc(x.style) + "</code>") +
          '<div class="gxs-tags">' + tags + "</div></div></div>";
      }).join("") + '</div><div class="gxs-railnav"><button type="button" data-dir="-1" aria-label="Previous">←</button><button type="button" data-dir="1" aria-label="Next">→</button></div></div>';
    var rail = $(".gxs-rail", m);
    var step = function (d) { var w = rail.firstElementChild ? rail.firstElementChild.getBoundingClientRect().width + 26 : 300; rail.scrollBy({ left: d * w, behavior: reduceMotion ? "auto" : "smooth" }); };
    $$(".gxs-railnav button", m).forEach(function (b) { b.addEventListener("click", function () { step(+b.dataset.dir); }); });
    rail.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") { e.preventDefault(); step(1); } if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); } });
    wirePlayers(m);
  }

  function renderFolder(m) {
    var mods = (S.modules && S.modules.length ? S.modules : C.included) || [];
    if (!mods.length) { m.hidden = true; return; }
    var bonuses = C.bonuses || [];
    m.innerHTML = '<div class="gxs-wrap">' + head("What's inside", "Everything Claude needs. <em>In one folder.</em>", "Not a PDF. Not a course. A working Claude Code workspace.") +
      '<div class="gxs-finder gxs-reveal"><div class="gxs-bar"><span class="gxs-dot" style="background:#ef4444"></span><span class="gxs-dot" style="background:#eab308"></span><span class="gxs-dot" style="background:#22c55e"></span><span style="margin-left:8px">' + esc(S.rootFolder || "ai-video-studio/") + "</span></div>" +
      mods.map(function (x) { return '<div class="gxs-row">' + I.folder + "<b>" + esc(x.name) + "</b><p>" + esc(x.desc) + '</p><span class="gxs-chip">' + esc(x.tag) + "</span></div>"; }).join("") +
      (bonuses.length ? '<div class="gxs-row is-bonus">' + I.gift + "<b>bonus/</b><p>" + esc(bonuses.map(function (b) { return b.title; }).join(" and ")) + '.</p><span class="gxs-chip free">FREE</span></div>' : "") +
      '<div class="gxs-foot">' + mods.length + " folders · runs inside Claude Code · Windows &amp; Mac</div></div></div>";
  }

  function renderBonuses(m) {
    var b = C.bonuses || [];
    if (!b.length) { m.hidden = true; return; }
    var icons = [I.video, I.doc];
    m.innerHTML = '<div class="gxs-wrap">' + head("Included with your order", "Free bonuses, <em>in the same download.</em>") +
      '<div class="gxs-bonus">' + b.map(function (x, i) {
        return '<div class="gxs-bcard gxs-reveal"><div class="gxs-bicon">' + (icons[i] || I.gift) + "</div><h3>" + esc(x.title) + "</h3><p>" + esc(x.desc) + '</p><span class="gxs-free">INCLUDED FREE</span></div>';
      }).join("") + "</div></div>";
  }

  function renderReviews(m) {
    var r = (S.testimonials || []).filter(function (x) { return x && x.quote && x.name; });
    if (!r.length) { m.hidden = true; return; }
    m.innerHTML = '<div class="gxs-wrap">' + head("What buyers say", "From people <em>using it.</em>") +
      '<div class="gxs-reviews">' + r.map(function (x) {
        var n = Math.max(0, Math.min(5, +x.rating || 0));
        return '<figure class="gxs-review gxs-reveal">' + (n ? '<div class="gxs-stars" aria-label="' + n + ' out of 5">' + "★★★★★".slice(0, n) + "</div>" : "") +
          "<blockquote>" + esc(x.quote) + "</blockquote><figcaption><b>" + esc(x.name) + "</b>" + (x.role ? "<small>" + esc(x.role) + "</small>" : "") + "</figcaption></figure>";
      }).join("") + "</div>" + ctaHtml() + "</div>";
  }

  function renderTutorial(m) {
    var src = S.tutorialVideo || C.tutorialVideo, poster = S.tutorialPoster || C.tutorialPoster;
    var file = src ? src.split("/").pop() : "tutorial.mp4";
    m.innerHTML = '<div class="gxs-wrap">' + head("Video tutorial", "How to use <em>AI Video Studio</em>", "Download it, open it in Claude Code and type one line.") +
      '<div class="gxs-tut gxs-reveal"><div class="gxs-bar"><span><span class="gxs-dot" style="background:#ef4444;display:inline-block"></span> <span class="gxs-dot" style="background:#eab308;display:inline-block"></span> <span class="gxs-dot" style="background:#22c55e;display:inline-block"></span>&nbsp; how-to · ' + esc(file) + '</span><span class="gxs-dur" data-gxs-dur>--:--</span></div>' +
      '<div class="gxs-media" data-gxs-tut>' +
      (src ? '<video playsinline preload="metadata" poster="' + esc(poster || "") + '" src="' + esc(src) + '" aria-label="AI Video Studio tutorial"></video>' +
        '<button type="button" class="gxs-bigplay" aria-label="Play tutorial with sound">' + I.play + "</button>"
        : '<div class="gxs-ph"><div><b>Tutorial video coming soon</b>Placeholder: add tutorialVideo in the config.</div></div>') +
      '</div><div class="gxs-bar" style="border:0;border-top:1px solid var(--gxs-line)"><span>checkout → download → Claude Code → video</span><span data-gxs-dur>--:--</span></div></div>' + ctaHtml() + "</div>";
    var v = $("video", m); if (!v) return;
    var fmt = function (s) { s = Math.round(s); return Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + (s % 60); };
    v.addEventListener("loadedmetadata", function () { if (isFinite(v.duration)) $$("[data-gxs-dur]", m).forEach(function (d) { d.textContent = fmt(v.duration); }); });
    var wrap = $("[data-gxs-tut]", m);
    $(".gxs-bigplay", m).addEventListener("click", function () {
      players.forEach(function (p) { p.v.muted = true; sync(p); });
      v.muted = false; v.controls = true; var r = v.play(); if (r && r.catch) r.catch(function () {});
    });
    v.addEventListener("play", function () { wrap.classList.add("is-playing"); v.controls = true; players.forEach(function (p) { if (!p.v.muted) { p.v.muted = true; sync(p); } }); });
  }

  function renderSteps(m) {
    var s = S.steps || [];
    if (!s.length) { m.hidden = true; return; }
    m.innerHTML = '<div class="gxs-wrap">' + head("Getting started", "Three steps. <em>Then just type.</em>") +
      '<div class="gxs-steps">' + s.map(function (x) {
        return '<div class="gxs-step gxs-reveal"><span class="gxs-num">' + esc(x.n) + "</span><h3>" + esc(x.title) + "</h3><p>" + esc(x.body) + "</p>" + (x.chip ? '<span class="gxs-tag">' + esc(x.chip) + "</span>" : "") + "</div>";
      }).join("") + "</div>" + ctaHtml("One-time payment · Instant download · " + ((C.bonuses || []).length ? (C.bonuses.length + " free bonuses") : "Lifetime licence")) + "</div>";
  }

  function renderSticky() {
    if (S.sticky === false) return;
    var bar = document.createElement("div");
    bar.className = "gxs gxs-sticky";
    var pct = offerActive() ? C.promoPercent : 0;
    bar.innerHTML = '<div class="gxs-sticky-in"><div><div class="gxs-sticky-name">' + esc(productName) + '</div><div class="gxs-sticky-price"><b data-gxs-price>' + esc(priceText()) + "</b> one-time" +
      (pct ? ' <span class="gxs-sticky-offer" data-gxs-offer>Code ' + esc(C.promoCode) + " · " + esc(pct) + "% off</span>" : "") + "</div></div>" +
      '<button type="button" class="gxs-btn" data-gxs-buy>Buy now</button></div>';
    document.body.appendChild(bar);
    document.body.classList.add("gxs-has-sticky");
    var onScroll = function () {
      var pr = $("#pricing"), r = pr && pr.getBoundingClientRect();
      var overPricing = r && r.top < innerHeight && r.bottom > 0;
      bar.classList.toggle("is-on", scrollY > 480 && !overPricing);
    };
    addEventListener("scroll", onScroll, { passive: true }); onScroll();
  }

  function refreshPrice() { var t = priceText(); if (t) $$("[data-gxs-price]").forEach(function (e) { e.textContent = t; }); }

  function init() {
    var R = { offer: renderOffer, cards: renderCards, gallery: renderGallery, folder: renderFolder, bonuses: renderBonuses, reviews: renderReviews, tutorial: renderTutorial, steps: renderSteps };
    // Auto-placement: create mount points next to existing sections, so index.html needs no markup edits.
    (S.placement || []).forEach(function (pl) {
      if ($('[data-gxs="' + pl.key + '"]')) return;
      var ref = $(pl.replace || pl.after || pl.before);
      if (!ref) return;
      var sec = document.createElement("section");
      sec.setAttribute("data-gxs", pl.key);
      if (pl.id) sec.id = pl.id;
      if (pl.after) ref.parentNode.insertBefore(sec, ref.nextSibling); else ref.parentNode.insertBefore(sec, ref);
      if (pl.replace) sec.setAttribute("data-gxs-replaces", pl.replace);
    });
    $$("[data-gxs]").forEach(function (m) {
      var fn = R[m.getAttribute("data-gxs")];
      if (!fn) return;
      m.classList.add("gxs");
      try { fn(m); } catch (err) { m.hidden = true; if (window.console) console.error("[gxs]", err); }
      var rep = m.getAttribute("data-gxs-replaces"), old = rep && $(rep);
      if (old && !m.hidden) {
        var oldId = old.id; old.hidden = true; old.style.display = "none"; old.id = oldId + "-previous";
        if (!m.id) m.id = oldId;
      }
    });
    renderSticky();
    if ("IntersectionObserver" in window && !reduceMotion) {
      var rio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); rio.unobserve(e.target); } }); }, { threshold: 0.12 });
      $$(".gxs-reveal").forEach(function (el) { rio.observe(el); });
    } else $$(".gxs-reveal").forEach(function (el) { el.classList.add("is-in"); });
    // The existing script loads the live price from the API; pick it up when it lands.
    setTimeout(refreshPrice, 1500); setTimeout(refreshPrice, 4000);
    document.addEventListener("visibilitychange", function () { if (document.hidden) players.forEach(function (p) { p.v.pause(); }); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
