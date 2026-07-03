/* =====================================================================
   PrimeGuards Landing — interactions
   Vanilla JS, no framework. Progressive enhancement.
   ===================================================================== */
(function () {
  "use strict";
  var $  = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* -------------------- lightweight tracking bus --------------------
     Fires dataLayer events (GTM/GA4). Safe no-op if GTM absent. */
  window.dataLayer = window.dataLayer || [];
  function track(event, params) {
    try { window.dataLayer.push(Object.assign({ event: event }, params || {})); } catch (e) {}
  }

  /* -------------------- UTM / click-id capture -------------------- */
  var LEAD_CTX = (function () {
    var q = new URLSearchParams(window.location.search);
    var keep = ["utm_source","utm_medium","utm_campaign","utm_term","utm_content","gclid","gbraid","wbraid","fbclid","msclkid"];
    var ctx = { landing_page: window.location.href, referrer: document.referrer || "" };
    keep.forEach(function (k) { if (q.get(k)) ctx[k] = q.get(k); });
    try {
      var stored = JSON.parse(sessionStorage.getItem("pg_lead_ctx") || "{}");
      ctx = Object.assign(stored, ctx);
      sessionStorage.setItem("pg_lead_ctx", JSON.stringify(ctx));
    } catch (e) {}
    return ctx;
  })();

  /* ==================================================================
     HERO VIDEO — half speed, looped, resilient autoplay
     ================================================================== */
  var heroVideo = $("#heroVideo");
  if (heroVideo) {
    var slow = function () { try { heroVideo.playbackRate = 0.5; } catch (e) {} };
    heroVideo.addEventListener("loadedmetadata", slow);
    heroVideo.addEventListener("play", slow);
    slow();
    var tryPlay = heroVideo.play && heroVideo.play();
    if (tryPlay && typeof tryPlay.catch === "function") { tryPlay.catch(function () {}); }
  }

  /* ==================================================================
     STICKY HEADER shrink
     ================================================================== */
  var header = $("#siteHeader");
  var onScroll = function () {
    if (window.scrollY > 24) header.classList.add("scrolled");
    else header.classList.remove("scrolled");
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ==================================================================
     MODAL (quote form)
     ================================================================== */
  var modal = $("#quoteModal");
  var lastFocused = null;

  function openModal(service, source) {
    lastFocused = document.activeElement;
    if (service) {
      var sel = $("[data-service-select]", modal);
      if (sel) {
        var found = Array.prototype.some.call(sel.options, function (o) {
          if (o.value === service || o.text === service) { sel.value = o.value; return true; }
        });
        if (!found && service === "Not sure yet") sel.value = "Not sure yet";
      }
    }
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-lock");
    track("quote_modal_open", { service: service || "", source: source || "" });
    var firstField = $("input, select", modal);
    setTimeout(function () { if (firstField) firstField.focus(); }, 60);
    document.addEventListener("keydown", escClose);
  }
  function closeModal() {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-lock");
    document.removeEventListener("keydown", escClose);
    if (lastFocused) lastFocused.focus();
  }
  function escClose(e) { if (e.key === "Escape") closeModal(); }

  // Open triggers (any element with data-open-modal)
  $$("[data-open-modal]").forEach(function (el) {
    el.addEventListener("click", function (e) {
      // allow tel: links to still dial; only intercept non-anchors
      if (el.tagName === "A" && el.getAttribute("href") && el.getAttribute("href").indexOf("tel:") === 0) return;
      e.preventDefault();
      openModal(el.getAttribute("data-service") || "", el.getAttribute("data-cta") || el.className);
    });
  });
  $$("[data-close-modal]").forEach(function (el) { el.addEventListener("click", closeModal); });

  // Focus trap
  modal.addEventListener("keydown", function (e) {
    if (e.key !== "Tab") return;
    var f = $$("a[href], button:not([disabled]), input, select, textarea", modal).filter(function (n) { return n.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  /* ==================================================================
     CTA click tracking (calls + all CTAs)
     ================================================================== */
  $$("[data-cta]").forEach(function (el) {
    el.addEventListener("click", function () {
      var cta = el.getAttribute("data-cta");
      var isCall = (el.getAttribute("href") || "").indexOf("tel:") === 0;
      track(isCall ? "call_click" : "cta_click", { cta_id: cta });
    });
  });

  /* ==================================================================
     FORMS — validation, submit, tracking, success
     ================================================================== */
  function serialize(form) {
    var data = {};
    $$("input, select, textarea", form).forEach(function (f) { if (f.name) data[f.name] = f.value.trim(); });
    return Object.assign(data, LEAD_CTX, {
      form_id: form.getAttribute("data-form"),
      device: window.innerWidth < 720 ? "mobile" : "desktop",
      submitted_at: new Date().toISOString()
    });
  }

  function validate(form) {
    var ok = true;
    $$("[required]", form).forEach(function (f) {
      var wrap = f.closest(".field");
      var valid = f.value && f.value.trim() !== "";
      if (f.type === "email" && valid) valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value);
      if (f.type === "tel" && valid) valid = f.value.replace(/\D/g, "").length >= 10;
      if (wrap) wrap.classList.toggle("invalid", !valid);
      if (!valid && ok) { f.focus(); }
      if (!valid) ok = false;
    });
    return ok;
  }

  var startedForms = {};
  $$("form[data-form]").forEach(function (form) {
    var id = form.getAttribute("data-form");

    // form_start (first interaction)
    form.addEventListener("input", function () {
      if (!startedForms[id]) { startedForms[id] = true; track("form_start", { form_id: id }); }
    }, { once: false });

    // clear invalid on change
    $$("input, select, textarea", form).forEach(function (f) {
      f.addEventListener("input", function () { var w = f.closest(".field"); if (w) w.classList.remove("invalid"); });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validate(form)) { toast("Please complete the highlighted fields."); return; }
      var payload = serialize(form);
      var btn = $("button[type=submit]", form);
      var orig = btn ? btn.textContent : "";
      if (btn) { btn.disabled = true; btn.textContent = "Sending…"; }

      track("generate_lead", { form_id: id, service: payload.service || "", state: payload.state || "", timing: payload.timing || "" });

      /* ---------------------------------------------------------------
         DELIVERY HOOK — replace this block with your real endpoint:
         fetch("/api/lead", { method:"POST", headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload) })
         or GoHighLevel / Zapier / Formspree webhook.
         Simulated success below so the funnel is testable out of the box.
         --------------------------------------------------------------- */
      console.log("[PrimeGuards lead]", payload);
      setTimeout(function () {
        if (btn) { btn.disabled = false; btn.textContent = orig; }
        form.reset();
        if (modal.classList.contains("open")) closeModal();
        showThankYou(payload);
      }, 750);
    });
  });

  function showThankYou(payload) {
    track("lead_success", { service: payload.service || "" });
    toast("✓ Request received. A coordinator will contact you shortly — 24/7.");
    // Optional: redirect to a real thank-you page for conversion tracking:
    // window.location.href = "/thank-you";
  }

  /* ==================================================================
     TOAST
     ================================================================== */
  var toastEl = $("#toast"), toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 4200);
  }

  /* ==================================================================
     30-SECOND PROMO POPUP (once per session)
     ================================================================== */
  var promo = $("#promoModal");
  function openPromo(source) {
    if (modal.classList.contains("open")) return;             // don't stack over quote modal
    if (sessionStorage.getItem("pg_promo_seen")) return;
    promo.classList.add("open");
    promo.setAttribute("aria-hidden", "false");
    sessionStorage.setItem("pg_promo_seen", "1");
    track("promo_shown", { trigger: source || "timer" });
  }
  function closePromo() {
    promo.classList.remove("open");
    promo.setAttribute("aria-hidden", "true");
  }
  $$("[data-close-promo]").forEach(function (el) { el.addEventListener("click", closePromo); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && promo.classList.contains("open")) closePromo(); });
  if (!sessionStorage.getItem("pg_promo_seen")) {
    // 30-second timer
    setTimeout(function () { openPromo("timer"); }, 30000);

    // Exit-intent: fire when the cursor leaves through the top of the viewport (desktop)
    var exitArmed = false;
    setTimeout(function () { exitArmed = true; }, 4000); // don't fire in the first few seconds
    document.addEventListener("mouseout", function (e) {
      if (!exitArmed) return;
      if (e.relatedTarget || e.toElement) return;        // still inside the document
      if (e.clientY > 8) return;                          // only the top edge counts
      openPromo("exit-intent");
    });
  }

  /* ==================================================================
     GOOGLE REVIEW WIDGET — dismiss + rotate snippets
     ================================================================== */
  var greview = $("#greview");
  var greviewPill = $(".greview-pill", greview);
  function minimizeReview() { greview.classList.add("min"); try { sessionStorage.setItem("pg_greview_min", "1"); } catch (e) {} track("greview_minimize", {}); }
  function expandReview() { greview.classList.remove("min"); try { sessionStorage.removeItem("pg_greview_min"); } catch (e) {} }
  $(".greview-close", greview).addEventListener("click", minimizeReview);
  if (greviewPill) greviewPill.addEventListener("click", expandReview);
  if (sessionStorage.getItem("pg_greview_min")) greview.classList.add("min");

  /* Real PrimeGuards Google reviews (name + text) */
  var REVIEWS = [
    { n: "Dara W",          t: "I hired Prime Guards and my experience was one in a million. I highly recommend this company for all your security needs. The customer service was very pleasant and helpful." },
    { n: "Zaid Velez",      t: "I recently hired Prime Guards for an overnight shoot, and I was absolutely blown away by their professionalism and service. They were a cut above the rest." },
    { n: "Mitch Borst",     t: "Had a very good experience dealing with Adam and the whole team. They did a great job and really went above and beyond. Strongly recommend!" },
    { n: "Meryl Manske",    t: "Great experience from start to finish. Sales team is incredibly knowledgeable & accommodating. Very professional & experienced guards. 10 out of 10." },
    { n: "Bianka Campos",   t: "I just love working with this company. I do fundraisers around the city and they are always ready to accommodate my needs. Pilar makes it so easy." },
    { n: "Sara Shangle",    t: "I had a wonderful experience with Prime Guards from A-Z. Everything from the sales process to the guards themselves. I worked with Adam and highly recommend." },
    { n: "Bob Page",        t: "The entire experience from start to finish was very professional, fast and easy. Officer Kamel was friendly, professional, punctual and effective." },
    { n: "Michael Osorio",  t: "I was in need of last-minute security and Prime Guard was recommended to me. Everything was handled professionally and quickly. Now my go-to security." },
    { n: "Karen Cohen",     t: "Excellent customer service and really professional employees. Very happy with my experience and would highly recommend their services." },
    { n: "Torriente Belkys",t: "This is definitely the best security company I know! I would recommend them a million times. Thank you for such great customer service." },
    { n: "Rebecca Fessler", t: "I've worked with PrimeGuards for events in Seattle and Portland and can't recommend them more. Martin Silva and Tierra Davis went over and beyond." },
    { n: "SHEALYN ZITNER",  t: "I got my services with Adam W and I'm very happy. Sales and customer service amazing. Highly recommend and look forward to more business." }
  ];
  var qEl = $("[data-greview-quote]"), nEl = $("[data-greview-name]"), avEl = $("[data-greview-avatar]"), ri = 0;
  function renderReview(i) {
    var r = REVIEWS[i];
    if (qEl) qEl.textContent = "“" + r.t + "”";
    if (nEl) nEl.textContent = r.n;
    if (avEl) avEl.textContent = r.n.charAt(0).toUpperCase();
  }
  if (qEl) {
    renderReview(0);
    setInterval(function () {
      if (prefersReduced) { ri = (ri + 1) % REVIEWS.length; renderReview(ri); return; }
      qEl.style.opacity = "0"; if (nEl) nEl.style.opacity = "0";
      setTimeout(function () {
        ri = (ri + 1) % REVIEWS.length; renderReview(ri);
        qEl.style.opacity = "1"; if (nEl) nEl.style.opacity = "1";
      }, 400);
    }, 5500);
  }

  /* ==================================================================
     COUNT-UP stats
     ================================================================== */
  function countUp(el) {
    var target = parseInt(el.getAttribute("data-count"), 10);
    if (prefersReduced || isNaN(target)) { el.textContent = target || el.textContent; return; }
    var start = 0, dur = 1200, t0 = performance.now();
    (function step(now) {
      var p = Math.min((now - t0) / dur, 1);
      el.textContent = Math.round((1 - Math.pow(1 - p, 3)) * target);
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* ==================================================================
     SCROLL REVEAL + count-up triggers (IntersectionObserver)
     ================================================================== */
  var revealSelector = ".section-title, .section-lead, .proof-grid li, .service-card, .step, .why-list li, .test-card, .pain-list li, .hero-form-card, .map-shell, .full-form";
  $$(revealSelector).forEach(function (el, i) {
    el.classList.add("reveal");
    el.style.transitionDelay = Math.min(i % 6, 5) * 55 + "ms";
  });
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    $$(".reveal").forEach(function (el) { io.observe(el); });

    var statIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { countUp(en.target); statIO.unobserve(en.target); } });
    }, { threshold: 0.6 });
    $$("[data-count]").forEach(function (el) { statIO.observe(el); });
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("in"); });
    $$("[data-count]").forEach(countUp);
  }

  /* ==================================================================
     SMOOTH ANCHOR + year
     ================================================================== */
  $("#year").textContent = new Date().getFullYear();

  /* ==================================================================
     INTERACTIVE SERVICE MAP (Leaflet, lazy-loaded on scroll)
     ================================================================== */
  var CITIES = [
    // California
    ["Los Angeles","CA",34.0522,-118.2437],["San Diego","CA",32.7157,-117.1611],["San Jose","CA",37.3382,-121.8863],
    ["San Francisco","CA",37.7749,-122.4194],["Fresno","CA",36.7378,-119.7871],["Sacramento","CA",38.5816,-121.4944],
    ["Long Beach","CA",33.7701,-118.1937],["Oakland","CA",37.8044,-122.2712],["Bakersfield","CA",35.3733,-119.0187],["Anaheim","CA",33.8366,-117.9143],
    // Florida
    ["Jacksonville","FL",30.3322,-81.6557],["Miami","FL",25.7617,-80.1918],["Tampa","FL",27.9506,-82.4572],
    ["Orlando","FL",28.5383,-81.3792],["St. Petersburg","FL",27.7676,-82.6403],["Fort Lauderdale","FL",26.1224,-80.1373],["Tallahassee","FL",30.4383,-84.2807],
    // Arizona
    ["Phoenix","AZ",33.4484,-112.0740],["Tucson","AZ",32.2226,-110.9747],["Mesa","AZ",33.4152,-111.8315],
    ["Chandler","AZ",33.3062,-111.8413],["Scottsdale","AZ",33.4942,-111.9261],["Glendale","AZ",33.5387,-112.1860],
    // Texas
    ["Houston","TX",29.7604,-95.3698],["San Antonio","TX",29.4241,-98.4936],["Dallas","TX",32.7767,-96.7970],
    ["Austin","TX",30.2672,-97.7431],["Fort Worth","TX",32.7555,-97.3308],["El Paso","TX",31.7619,-106.4850],
    // New York
    ["New York City","NY",40.7128,-74.0060],["Buffalo","NY",42.8864,-78.8784],["Rochester","NY",43.1566,-77.6088],
    ["Albany","NY",42.6526,-73.7562],["Syracuse","NY",43.0481,-76.1474],
    // New Jersey
    ["Newark","NJ",40.7357,-74.1724],["Jersey City","NJ",40.7178,-74.0431],["Paterson","NJ",40.9168,-74.1718],
    ["Trenton","NJ",40.2206,-74.7597],["Atlantic City","NJ",39.3643,-74.4229],
    // Tennessee
    ["Nashville","TN",36.1627,-86.7816],["Memphis","TN",35.1495,-90.0490],["Knoxville","TN",35.9606,-83.9207],["Chattanooga","TN",35.0456,-85.3097],
    // Illinois
    ["Chicago","IL",41.8781,-87.6298],["Aurora","IL",41.7606,-88.3201],["Naperville","IL",41.7508,-88.1535],
    ["Springfield","IL",39.7817,-89.6501],["Rockford","IL",42.2711,-89.0940],
    // Georgia
    ["Atlanta","GA",33.7490,-84.3880],["Augusta","GA",33.4735,-82.0105],["Savannah","GA",32.0809,-81.0912],
    ["Columbus","GA",32.4610,-84.9877],["Athens","GA",33.9519,-83.3576],
    // Alabama
    ["Birmingham","AL",33.5186,-86.8104],["Montgomery","AL",32.3668,-86.3000],["Mobile","AL",30.6954,-88.0399],["Huntsville","AL",34.7304,-86.5861]
  ];

  var mapEl = $("#serviceMap"), mapInit = false;
  function loadMap() {
    if (mapInit) return; mapInit = true;

    var css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    css.integrity = "sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=";
    css.crossOrigin = "";
    document.head.appendChild(css);

    var js = document.createElement("script");
    js.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    js.integrity = "sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=";
    js.crossOrigin = "";
    js.onload = initMap;
    js.onerror = function () { mapEl.innerHTML = '<div style="padding:40px;text-align:center;color:#b8b8b8">Coverage across 55+ metros nationwide. Call (888) 266-6403 for your city.</div>'; };
    document.body.appendChild(js);
  }

  function initMap() {
    if (!window.L) return;
    var map = L.map(mapEl, { scrollWheelZoom: false, zoomControl: true, attributionControl: true })
              .setView([37.8, -96], 4);

    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
      subdomains: "abcd", maxZoom: 19,
      attribution: '&copy; OpenStreetMap &copy; CARTO'
    }).addTo(map);

    var icon = L.divIcon({ className: "pg-pin", html: "<span></span>", iconSize: [16,16], iconAnchor: [8,16], popupAnchor: [0,-16] });

    CITIES.forEach(function (c) {
      var m = L.marker([c[2], c[3]], { icon: icon, title: c[0] + ", " + c[1] }).addTo(map);
      m.bindPopup(
        "<b>" + c[0] + "</b><br>" + c[1] + " service metro" +
        '<div class="pop-btn" data-pop-service="' + c[0] + '">Request coverage &rarr;</div>'
      );
    });

    map.on("popupopen", function (e) {
      var b = e.popup._contentNode ? e.popup._contentNode.querySelector("[data-pop-service]") : null;
      if (b) b.addEventListener("click", function () { map.closePopup(); openModal("", "map-pin"); });
    });

    // enable wheel zoom only after click (avoids scroll hijack)
    map.on("click", function () { map.scrollWheelZoom.enable(); });
    map.on("mouseout", function () { map.scrollWheelZoom.disable(); });
  }

  if ("IntersectionObserver" in window && mapEl) {
    var mapIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { loadMap(); mapIO.disconnect(); } });
    }, { rootMargin: "300px" });
    mapIO.observe(mapEl);
  } else {
    loadMap();
  }
})();
