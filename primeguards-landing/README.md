# PrimeGuards — High-Converting Landing Page

A fast, self-contained PPC / lead-gen landing page for **PrimeGuards** built around one promise:
**24/7 nationwide security guards — armed, unarmed, patrol & specialized — deployed fast.**

Static HTML/CSS/JS (no build step). Drops into any host, GoHighLevel, WordPress, Webflow embed, or a CDN. Built to load in under ~2s.

## Files
```
primeguards-landing/
├─ index.html      # Full page markup + structured data
├─ styles.css      # Dark authoritative theme (brand tokens at top of file)
├─ app.js          # Modals, forms, 30s popup, map, tracking, reveals
├─ assets/         # Drop real logo + photos here (see below)
└─ README.md
```

## Run locally
```bash
cd primeguards-landing
npx serve .          # or: python3 -m http.server 8080
```

---

## What's included (every requested component)
- **Sticky header** that shrinks on scroll — logo + click-to-call + Request Quote.
- **Hero** with message-matched headline, trust chips, dual CTA, and an above-the-fold quick-quote form.
- **Diverse CTAs** throughout (hero, problem, services, how, why, testimonials, map, final).
- **Clickable service cards** → open a **pop-up quote form pre-filled** for that service.
- **Floating bottom-right actions**: Click-to-Call + Get Quote (desktop).
- **Floating bottom-left Google Reviews** widget (dismissible, rotating snippets).
- **Sticky mobile bottom bar**: Call 24/7 + Request Quote.
- **30-second pop-up** prompting a quote or call (once per session via `sessionStorage`).
- **Interactive Leaflet map** with red pins on major cities in **CA, FL, AZ, TX, NY, NJ, TN, IL, GA, AL** — tap a pin → request coverage in that city. Lazy-loaded on scroll.
- **Full qualifying form** + modal form with client-side validation and success toast.
- **FAQ** accordion, **final CTA**, minimal legal footer (no site nav / exits).
- Smooth, reduced-motion-aware transitions; count-up stats; scroll reveals.

## Brand / design
- Colors (CSS variables in `styles.css` `:root`): base black `#0e0f11`, ink `#f5f5f5`, brand red `#d52b1e`, gray `#b8b8b8`.
- Type: **Oswald** (condensed, authoritative display) + **Inter** (clean body) — Google Fonts.
- Dark, operational, disciplined register. No stock-photo clichés, no carousels, no gradient text.

---

## ⚙️ Wire up before launch

### 1. Real logo + photos — ✅ installed
Client assets are already in `assets/` and wired in:
| File | Used for |
|---|---|
| `logo-white.png` | Header, footer, team section (dark backgrounds) |
| `logo-black.png` | "Why PrimeGuards" brand callout (light section) |
| `logo-mark.png` (small PG shield) | Favicon + 30s promo modal badge |
| `hero-bg.mp4` | Hero background video — **played at 0.5× speed, looped, muted, with a ~70–86% dark overlay** (`app.js` sets `playbackRate`) |
| `team.png` | Team/About section full-bleed backdrop (3-officer photo) |
| `team-1.png`, `team-2.png`, `team-3.png` | Team/About gallery (real branded fleet, training, patrol SUV) — **~2.5 MB each, compress to WebP before launch** |
| `guard-3.jpg` | Problem section backdrop (patrol) |
| `plan.png` | How-It-Works backdrop (planning/briefing) |
| `guard-4.jpg` | Testimonials backdrop (night command post) |
| `armed-1.jpg` | Quote section backdrop (armed officer) |
| `guard-1.jpg` | Final-CTA backdrop (post standing) |
| `guard-2.jpg`, `plan-1.jpg` | Spares — swap into any section's `.bg-photo` if desired |

**Sections now alternate dark ↔ light** (`section--light` band every other section) to break up the scroll. Dark photo sections use `.section--photo` with a `<img class="bg-photo">` + `.bg-overlay`.

**Perf note:** `team.png`, `logo-mark.png`, and the video are large. Before launch, compress: convert JP/PNG backdrops to WebP (target < 200 KB), and transcode `hero-bg.mp4` to ~720p/H.264 + a WebM variant (target < 3–4 MB). The video is `preload="auto"` — consider `preload="metadata"` if LCP suffers.

> The centered nav banner reads **"24/7 Nationwide Security Guards Available Fast"** and is a sticky announcement strip that shrinks on scroll.

### 2. Form delivery endpoint
In `app.js`, find the **DELIVERY HOOK** block inside the submit handler and replace the simulated success with your real destination:
```js
fetch("https://YOUR-ENDPOINT/lead", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(payload)
});
```
`payload` already includes: all form fields, `service`, `state`, `timing`, `armed`, plus captured `utm_*`, `gclid`, `gbraid`, `wbraid`, `fbclid`, `msclkid`, `landing_page`, `referrer`, `device`, and `submitted_at`.
Works out-of-the-box with GoHighLevel inbound webhook, Zapier, Formspree, or a custom API.

### 3. Thank-you conversion
For clean Google Ads conversion attribution, redirect to a dedicated thank-you page after submit (uncomment in `showThankYou()`), or fire your conversion tag on the `lead_success` dataLayer event.

### 4. Phone / email
Update `(888) 266-6403` and `Info@primeguards.com` everywhere if these change (search & replace).

---

## 📊 Tracking (already emitting to `dataLayer`)
Add GTM + GA4; these events fire automatically — just create GA4/Ads triggers on them:

| Event | When |
|---|---|
| `cta_click` | any CTA button |
| `call_click` | any click-to-call (header, hero, FABs, mobile bar, final) |
| `quote_modal_open` | quote modal opens (+ `service`, `source`) |
| `form_start` | first field interaction (+ `form_id`) |
| `generate_lead` | valid submit (+ `service`, `state`, `timing`) |
| `lead_success` | submission accepted — **map this to your Ads conversion** |
| `promo_shown` | 30s popup displayed |

**Still to install:** GTM container, GA4, Google Ads conversion action, call tracking (e.g. CallRail dynamic number insertion), Microsoft Clarity/heatmap, scroll-depth (Clarity covers this), CRM lead-source mapping, and offline conversion upload for closed deals.

---

## 🧪 A/B testing roadmap (each with a hypothesis)
1. **Hero headline** — "…Need Coverage Fast" vs "Licensed Armed & Unarmed Security Guards Nationwide 24/7." *Mirrors armed/unarmed search intent.*
2. **Primary CTA** — "Request Immediate Security Quote" vs "Check Guard Availability." *Lower-friction framing for unsure visitors.*
3. **Hero proof** — trust chips only vs chips + 3 badges (24/7 / Nationwide / Licensed & Insured). *More proof above fold → more form starts.*
4. **Form length** — full form vs 2-step (service/city/state/phone → details). *Fewer initial fields lift mobile completion.*
5. **Proof placement** — testimonials mid-page vs one testimonial directly under hero. *Earlier trust for first-time visitors.*

---

## ✅ Launch QA checklist
- [ ] Real logo + compressed imagery in place
- [ ] Form posts to live endpoint; test lead lands in CRM
- [ ] Thank-you page / conversion event fires only on real submit
- [ ] GTM, GA4, Google Ads conversion, call tracking live and tested
- [ ] UTM / GCLID / GBRAID / WBRAID captured on submitted leads
- [ ] Click-to-call works on a real phone; sticky mobile bar visible
- [ ] Testimonials, licensing, insurance & any "nationwide / all-50-state" claims **verified & approved** before publishing
- [ ] Page speed tested (Lighthouse); images lazy-loaded
- [ ] Privacy Policy + Terms links point to real pages
- [ ] Tracking a **qualified-lead** metric, not just lead volume

> ⚠️ **Compliance note:** Verify every claim before going live — licensing/insurance language, testimonial permissions, and any staffing/experience/coverage claims. The copy is written to be honest and specific; keep it that way.
