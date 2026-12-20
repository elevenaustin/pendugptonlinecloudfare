/* GrowthX Tech AI Video Studio — Blizmatt layout + GrowthX Studio theme script.
 * Reads window.GX_CONFIG (studio-config.js) and window.GX_SHOWCASE (studio-showcase-config.js).
 * Preserves /order.html Razorpay + licensing backend flow.
 */
(function () {
  "use strict";

  var C = window.GX_CONFIG || {};
  var S = window.GX_SHOWCASE || {};
  var root = document.getElementById("bzx");
  var mqReduce = window.matchMedia;
  var reduced = !!(mqReduce && mqReduce("(prefers-reduced-motion: reduce)").matches);

  function $(sel, r) { return (r || document).querySelector(sel); }
  function $$(sel, r) { return Array.prototype.slice.call((r || document).querySelectorAll(sel)); }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function setAll(sel, txt) {
    $$(sel).forEach(function (e) { e.textContent = txt; });
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }

  /* ===== WIRE BUY LINKS & LIVE PRODUCT PRICE ===== */
  function wireBuy() {
    var href = (C.links && C.links.order) || "/order.html";
    $$("[data-buy]").forEach(function (a) { a.setAttribute("href", href); });
  }

  function applyProduct(p) {
    if (!p) return;
    if (p.price && p.price.display) setAll("[data-price]", p.price.display);
    initPriceExtras(p.price && p.price.paise);
    if (p.licence && p.licence.devices) setAll("[data-lic-devices]", p.licence.devices);
    if (p.available === false) {
      $$("[data-buy]").forEach(function (b) {
        b.setAttribute("aria-disabled", "true");
        b.textContent = "Currently unavailable";
      });
    }
  }

  function initPriceExtras(paise) {
    var was = C.compareAtDisplay;
    if (was) {
      $$("[data-compare]").forEach(function (e) { e.textContent = was; e.hidden = false; });
      setAll("[data-pc-main]", was);
      var wasN = parseFloat(String(was).replace(/[^\d.]/g, ""));
      var nowN = paise ? paise / 100 : parseFloat(String(C.fallbackDisplay || "").replace(/[^\d.]/g, ""));
      if (wasN > nowN && nowN > 0) {
        setAll("[data-price-badge]", Math.round((1 - nowN / wasN) * 100) + "% OFF · ONE-TIME PAYMENT");
      }
    }
    var r = S.rating;
    if (r && r.value && r.label) {
      setAll("[data-rate-val]", r.value);
      setAll("[data-rate-label]", r.label);
    }
  }

  function loadProduct() {
    if (C.fallbackDisplay) setAll("[data-price]", C.fallbackDisplay);
    initPriceExtras(C.razorpay && C.razorpay.amountPaise ? C.razorpay.amountPaise : null);
    if (C.licence && C.licence.devices) setAll("[data-lic-devices]", C.licence.devices);
    if (C.razorpay && C.razorpay.keyId) return;
    var api = C.api || {};
    if (!api.base || !api.endpoints || !api.endpoints.product) return;
    var url = api.base + api.endpoints.product + "?slug=" + encodeURIComponent(api.productSlug || "ai-video-studio");
    fetch(url, { headers: { accept: "application/json" } })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(applyProduct)
      .catch(function () { });
  }

  /* ===== OFFER COUPON + 5-MINUTE AUTO-RESET COUNTDOWN ===== */
  function initOffer() {
    if (!C.promoCode || !C.promoPercent) return;

    setAll("[data-offer-code]", C.promoCode);
    setAll("[data-offer-ribbon]", C.promoRibbon || ("Flat " + C.promoPercent + "% off"));
    $$("[data-offer], [data-offer-inline]").forEach(function (e) { e.hidden = false; });

    var DURATION_MS = 5 * 60 * 1000;
    var timerEnd = Date.now() + DURATION_MS;
    var t = $("[data-timer]");
    if (t) t.hidden = false;
    var fin = $("[data-final-cd]");
    if (fin) fin.hidden = false;

    var tick = function () {
      var left = timerEnd - Date.now();
      if (left <= 0) {
        timerEnd = Date.now() + DURATION_MS;
        left = DURATION_MS;
      }
      var s = Math.ceil(left / 1000);
      if (s > 300) s = 300;
      var m = Math.floor(s / 60);
      var sec = s % 60;

      var mEl = $('[data-t="m"]');
      var sEl = $('[data-t="s"]');
      if (mEl) mEl.textContent = pad(m);
      if (sEl) sEl.textContent = pad(sec);

      var cdText = $("[data-cd-text]");
      if (cdText) cdText.textContent = pad(m) + ":" + pad(sec);
      setTimeout(tick, 1000);
    };
    tick();

    $$("[data-copy]").forEach(function (btn) {
      var timerId = 0;
      btn.addEventListener("click", function () {
        var label = $("span", btn);
        var code = C.promoCode;
        var done = function () {
          btn.classList.add("ok");
          if (label) label.textContent = "Copied!";
          clearTimeout(timerId);
          timerId = setTimeout(function () {
            btn.classList.remove("ok");
            if (label) label.textContent = "Copy code";
          }, 2200);
        };
        var fallbackCopy = function () {
          var ta = document.createElement("textarea");
          ta.value = code;
          ta.setAttribute("readonly", "");
          ta.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0";
          document.body.appendChild(ta);
          ta.select();
          try { document.execCommand("copy"); } catch (e) { }
          document.body.removeChild(ta);
          done();
        };
        if (navigator.clipboard && window.isSecureContext) {
          navigator.clipboard.writeText(code).then(done, fallbackCopy);
        } else {
          fallbackCopy();
        }
      });
    });
  }

  /* ===== SMOOTH SCROLL ===== */
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
    var href = a && a.getAttribute("href");
    var target = href && href.length > 1 && document.getElementById(href.slice(1));
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    }
  });

  /* ===== MARQUEE + 49 STYLES WALL + FAQ + FOOTER ===== */
  function renderMarquee() {
    var host = $("[data-marquee]");
    if (!host) return;
    var chips = C.promptChips || [];
    if (chips.length >= 4) {
      var mid = Math.ceil(chips.length / 2);
      var row1 = chips.slice(0, mid).map(function (t) { return "<span>" + esc(t) + "</span>"; }).join("");
      var row2 = chips.slice(mid).map(function (t) { return "<span>" + esc(t) + "</span>"; }).join("");
      host.innerHTML = "<div>" + row1 + row1 + "</div><div>" + row2 + row2 + "</div>";
    } else {
      $$(".bz-mq > div", host).forEach(function (track) { track.innerHTML += track.innerHTML; });
    }
  }

  function renderStylesWall() {
    var host = $("[data-styles-wall]");
    var list = (C.styles || []).filter(Boolean);
    if (!host || !list.length) return;
    setAll("[data-styles-count]", list.length);
    var first = window.innerWidth < 640 ? 9 : 18;
    var base = C.styleImgBase || "/assets/img/styles/";
    var tile = function (n) {
      var label = String(n).replace(/-/g, " ");
      return '<figure class="gx-sw"><img src="' + esc(base + encodeURIComponent(n) + ".webp") + '" alt="' + esc(label) + ' style preview" loading="lazy" decoding="async" width="112" height="199"><span>' + esc(label) + "</span></figure>";
    };
    host.innerHTML = list.slice(0, first).map(tile).join("");
    if (list.length > first) {
      var wrap = document.createElement("div");
      wrap.className = "bz-ctr";
      wrap.style.marginTop = "24px";
      wrap.innerHTML = '<button type="button" class="bz-b2">Show all ' + list.length + " styles</button>";
      host.after(wrap);
      $("button", wrap).addEventListener("click", function () {
        host.insertAdjacentHTML("beforeend", list.slice(first).map(tile).join(""));
        wrap.remove();
      });
    }
  }

  function renderFaq() {
    var host = $("[data-faq]");
    var items = (C.faq || []).filter(function (x) { return x && x.q && x.a; });
    if (!host || !items.length) return;
    host.innerHTML = items.map(function (x, i) {
      return "<details" + (i === 0 ? " open" : "") + "><summary>" + esc(x.q) + "</summary><p>" + esc(x.a) + "</p></details>";
    }).join("");
    var ld = document.createElement("script");
    ld.type = "application/ld+json";
    ld.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: items.map(function (x) {
        return { "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } };
      })
    });
    document.head.appendChild(ld);
  }

  function renderFooter() {
    var links = C.footerLinks;
    var host = $("[data-footer-links]");
    if (host && links && links.length) {
      host.innerHTML = links.map(function (x) {
        return '<li><a href="' + esc(x.href) + '">' + esc(x.label) + "</a></li>";
      }).join("");
    }
    var waUrl = C.brand && C.brand.whatsappUrl;
    var waNum = C.brand && C.brand.whatsapp;
    var mail = C.brand && C.brand.supportEmail;
    if (waUrl && waNum) {
      $$("[data-support-email], [data-support-whatsapp]").forEach(function (a) {
        a.textContent = "WhatsApp " + waNum;
        a.href = waUrl;
        a.target = "_blank";
        a.rel = "noopener";
      });
    } else if (mail) {
      $$("[data-support-email]").forEach(function (a) {
        a.textContent = mail;
        a.href = "mailto:" + mail;
      });
    }
    setAll("[data-year]", new Date().getFullYear());
  }

  /* ===== ANIMATED PHONE MOCKUPS ===== */
  function animateNumbers(scene) {
    $$("[data-to]", scene).forEach(function (el) {
      var target = +el.getAttribute("data-to");
      var start = 0;
      if (reduced) { el.textContent = target; return; }
      el.textContent = "0";
      requestAnimationFrame(function step(ts) {
        if (!start) start = ts;
        var p = Math.min(1, (ts - start) / 900);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      });
    });
  }

  var phoneReels = [];
  if (root) {
    root.querySelectorAll(".bz-ph[data-reel]").forEach(function (ph) {
      var obj = {
        ph: ph,
        sc: $$(".bz-sc", ph),
        i: -1,
        run: 0,
        vis: 0,
        T: 0,
        pb: ph.querySelector(".pb i"),
        fl: ph.querySelector(".bz-fl")
      };
      obj.sc.forEach(function (sc) {
        obj.T += +sc.getAttribute("data-t") || 2;
        $$(".bz-cw", sc).forEach(function (cw) {
          Array.prototype.forEach.call(cw.children, function (w, idx) {
            w.style.setProperty("--w", idx);
          });
        });
      });
      ph._o = obj;
      phoneReels.push(obj);
    });
  }

  function nextScene(obj) {
    var prev = obj.sc[obj.i];
    if (prev) prev.classList.remove("on");
    obj.i = (obj.i + 1) % obj.sc.length;
    var cur = obj.sc[obj.i];
    obj.ph.classList.add("rn");
    cur.classList.add("on");
    if (!obj.i && obj.pb && obj.pb.animate) {
      if (obj.pa) obj.pa.cancel();
      obj.pa = obj.pb.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: obj.T * 1000, fill: "forwards" });
    }
    if (prev && obj.fl && obj.fl.animate) {
      obj.fl.animate([{ opacity: 0.45 }, { opacity: 0 }], { duration: 260, easing: "ease-out" });
    }
    animateNumbers(cur);
    obj.tm = setTimeout(function () { nextScene(obj); }, (+cur.getAttribute("data-t") || 2) * 1000);
  }

  function startReel(obj) {
    if (obj.run || reduced) return;
    obj.run = 1;
    if (obj.pa) obj.pa.play();
    nextScene(obj);
  }

  function stopReel(obj) {
    if (!obj.run) return;
    obj.run = 0;
    clearTimeout(obj.tm);
    if (obj.pa) obj.pa.pause();
  }

  /* ===== DEMO & TUTORIAL VIDEO PLAYERS (WITH SOUND) ===== */
  var demoVideos = [];
  function muteAllOthers(activeVideo) {
    $$(".bz-cs video").forEach(function (v) {
      v.muted = true;
      var card = v.closest(".bz-cs");
      if (card) card.classList.remove("snd");
    });
    demoVideos.forEach(function (v) {
      if (v !== activeVideo && !v.muted && !v.paused) v.pause();
    });
  }

  function warmDemoVideo(vid) {
    if (!vid || vid.getAttribute("src")) return;
    var src = vid.getAttribute("data-src");
    if (!src) return;
    vid.preload = "auto";
    vid.src = src;
  }

  $$(".bz-demo").forEach(function (box) {
    var vid = $("video", box);
    var playBtn = $(".bz-dpl", box);
    if (!vid || !playBtn) return;
    box._dv = vid;
    demoVideos.push(vid);

    var clearLoading = function () { box.classList.remove("ld"); };
    var resetOverlay = function () { clearLoading(); vid.controls = false; box.classList.remove("on"); };

    playBtn.addEventListener("click", function () {
      muteAllOthers(vid);
      warmDemoVideo(vid);
      vid.muted = false;
      vid.defaultMuted = false;
      vid.volume = 1;
      vid.controls = true;
      box.classList.add("on");
      if (vid.ended) vid.currentTime = 0;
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
    if (box.id === "demo" && !reduced) {
      setTimeout(function () { warmDemoVideo(vid); }, 150);
    }
  });

  /* ===== PROOF REEL CARDS (#proof .bz-csg — TAP FOR SOUND) ===== */
  var proofGrid = $(".bz-csg");
  var cardObs = "IntersectionObserver" in window
    ? new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var card = entry.target;
        var vid = card._f;
        if (!vid) return;
        if (!entry.isIntersecting) {
          vid.pause();
          vid.muted = true;
          card.classList.remove("snd");
        } else if (!reduced) {
          if (vid.readyState < 3) card.classList.add("ld");
          var p = vid.play();
          if (p && p.catch) p.catch(function () { card.classList.remove("ld"); });
        }
      });
    }, { threshold: 0.35 })
    : null;

  function toggleCardSound(card, vid) {
    if (!vid.muted) {
      vid.muted = true;
      card.classList.remove("snd");
      if (reduced) vid.pause();
      return;
    }
    muteAllOthers();
    vid.muted = false;
    vid.volume = 1;
    vid.currentTime = 0;
    card.classList.add("snd");
    var p = vid.play();
    if (p && p.catch) {
      p.catch(function () {
        vid.muted = true;
        card.classList.remove("snd");
        var p2 = vid.play();
        if (p2 && p2.catch) p2.catch(function () { });
      });
    }
  }

  function initProofCards() {
    if (!proofGrid) return;
    $$(".bz-cs", proofGrid).forEach(function (card) {
      if (card._f) return;
      var src = card.getAttribute("data-src");
      if (!src) return;

      var vid = document.createElement("video");
      vid.muted = true;
      vid.defaultMuted = true;
      vid.loop = true;
      vid.autoplay = !reduced && !cardObs;
      vid.playsInline = true;
      vid.setAttribute("muted", "");
      vid.setAttribute("playsinline", "");
      vid.setAttribute("disablepictureinpicture", "");
      vid.setAttribute("controlslist", "nodownload noremoteplayback");
      vid.preload = cardObs && !reduced ? "auto" : "metadata";
      var poster = card.getAttribute("data-poster");
      if (poster) vid.poster = poster;
      vid.src = src;

      var wrap = $(".bz-cse", card);
      wrap.appendChild(vid);
      card._f = vid;

      vid.addEventListener("playing", function () { card.classList.remove("ld"); });
      vid.addEventListener("waiting", function () { if (!vid.paused) card.classList.add("ld"); });
      vid.addEventListener("pause", function () { card.classList.remove("ld"); });

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "bz-csa";
      btn.setAttribute("aria-label", "Turn sound on or off");
      btn.innerHTML =
        '<span class="ic"><svg class="i off"><use href="#i-mute"/></svg><svg class="i on"><use href="#i-vol"/></svg></span><em class="t0">Tap for sound</em><em class="t1">Sound on</em>';
      btn.addEventListener("click", function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        toggleCardSound(card, vid);
      });
      wrap.appendChild(btn);
      wrap.addEventListener("click", function () { toggleCardSound(card, vid); });

      if (cardObs) cardObs.observe(card);
    });
  }

  document.addEventListener("visibilitychange", function () {
    if (proofGrid) {
      $$("video", proofGrid).forEach(function (v) {
        if (document.hidden) v.pause();
        else if (!reduced) { var p = v.play(); if (p && p.catch) p.catch(function () { }); }
      });
    }
    if (document.hidden) muteAllOthers();
    phoneReels.forEach(function (r) {
      if (document.hidden) stopReel(r);
      else if (r.vis) startReel(r);
    });
  });

  if (!("IntersectionObserver" in window)) {
    phoneReels.forEach(startReel);
    initProofCards();
  } else if (root) {
    var visObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var el = entry.target;
        var obj = el._o;
        var isVis = entry.isIntersecting;
        el.classList.toggle("bz-zz", !isVis);
        if (obj) {
          obj.vis = isVis;
          if (isVis) startReel(obj);
          else stopReel(obj);
        } else if (el._dv && !isVis && !el._dv.paused) {
          el._dv.pause();
        }
      });
    }, { threshold: 0.15 });

    phoneReels.forEach(function (r) { visObs.observe(r.ph); });
    $$(".bz-rl figure, .bz-mq, .bz-demo", root).forEach(function (el) { visObs.observe(el); });

    if (proofGrid) {
      var gridObs = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) {
          initProofCards();
          gridObs.disconnect();
        }
      }, { rootMargin: "700px 0px" });
      gridObs.observe(proofGrid);
    }

    var warmObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && entry.target._dv) {
          warmDemoVideo(entry.target._dv);
          warmObs.unobserve(entry.target);
        }
      });
    }, { rootMargin: "900px 0px" });
    $$(".bz-demo", root).forEach(function (el) { warmObs.observe(el); });
  }

  /* ===== WHATSAPP REVIEW LIGHTBOX ===== */
  function initReviewLightbox() {
    if (!root) return;
    var dlg = $(".bz-dlg", root);
    var reviewBtns = $$(".bz-rvg button", root);
    if (!dlg || !reviewBtns.length || !dlg.showModal) return;
    var curIdx = 0;

    function showSlide(idx) {
      curIdx = (idx + reviewBtns.length) % reviewBtns.length;
      $("img", dlg).src = reviewBtns[curIdx].getAttribute("data-full");
      $(".bz-dc", dlg).textContent = (curIdx + 1) + " / " + reviewBtns.length;
    }

    reviewBtns.forEach(function (btn, idx) {
      btn.addEventListener("click", function () {
        showSlide(idx);
        dlg.showModal();
      });
    });

    dlg.addEventListener("click", function (e) {
      var t = e.target;
      var nav = t.closest ? t.closest(".bz-nv") : null;
      if (t === dlg || (t.closest && t.closest(".bz-dx"))) {
        dlg.close();
      } else if (nav) {
        showSlide(curIdx + +nav.getAttribute("data-d"));
      }
    });

    dlg.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") showSlide(curIdx - 1);
      if (e.key === "ArrowRight") showSlide(curIdx + 1);
    });
  }

  function init() {
    wireBuy();
    loadProduct();
    initOffer();
    renderMarquee();
    renderStylesWall();
    initReviewLightbox();
    renderFaq();
    renderFooter();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
