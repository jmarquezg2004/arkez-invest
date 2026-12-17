# Full Spectrum Audit: Arkez Invest · rama `trabajo/arkez-pulido`

**Date**: 2026-12-17
**Mode**: Branch vs base (`feature/arkez-modernizacion` @ 2e5994f → `trabajo/arkez-pulido`), plus repo-health read of the Research payment/account flow
**Source**: `/home/user/arkez/repo`, commits 2f016d1, 07b1679, 0875bb8, +tests
**Lenses Run**: 9/10
**Lenses Skipped**: Backend Engineer (Rust/Tauri) — the project has no Rust/Tauri. Its server-side equivalent (Cloudflare Worker + D1 + Stripe + Supabase + Resend) was audited under *Production Readiness* and *Structural*.

> Ejecución condensada: las 10 lentes se aplicaron en una sola sesión, sin un subagente por lente. Cada hallazgo se basa en el código leído o en una medición real (Playwright contra `npm run preview`, `npm test`, `npm audit`).

---

## Master Verdict: APPROVE WITH CHANGES

The branch is safe to deploy to **staging/homologation**. Type-check passes, tests pass (73/73 with the local preview, 70/70 with the indexable profile), there are 0 production-dependency vulnerabilities, and the payment and accounts code is defensive: signed, idempotent webhook, test mode forced, secrets only server-side. The blockers for **production** are not code. They are infrastructure and credentials not yet configured (D1, Supabase, Stripe, Resend), no end-to-end run against real services, and a performance problem: the integrated site's catch-all route ships about 1.1 MB of JS (recharts included) on every page.

## Verdict by Lens

| # | Lens | Verdict | Critical | Recommendations |
|---|------|---------|----------|-----------------|
| 1 | Design Engineer | APPROVE WITH CHANGES | 0 | 3 |
| 2 | UX Engineer | APPROVE WITH CHANGES | 0 | 4 |
| 3 | Frontend Engineer | APPROVE | 0 | 2 |
| 4 | Backend Engineer | Skipped | – | – |
| 5 | Structural Engineer | APPROVE WITH CHANGES | 0 | 2 |
| 6 | Repo Maintainer | APPROVE WITH CHANGES | 0 | 3 |
| 7 | Production Readiness | NEEDS REWORK (for production) / APPROVE (for staging) | 2 | 4 |
| 8 | DX Engineer | APPROVE | 0 | 2 |
| 9 | Performance Engineer | APPROVE WITH CHANGES | 1 | 2 |
| 10 | Accessibility Engineer | APPROVE | 0 | 2 |

## All Critical Issues (Must Fix before production)

| # | Issue | Lens(es) | File(s) | Impact | Fix |
|---|-------|----------|---------|--------|-----|
| C1 | Payments, accounts and delivery are only verified with mocks; never run against Stripe Sandbox, Supabase, D1 and Resend | Prod Readiness | `scripts/research-*.mjs`, `docs/arkez-stripe-staging.md` | Unproven checkout/OTP/delivery in the real environment | Run steps 1–6 of `docs/arkez-stripe-staging.md` in homologation (needs the credentials listed below) |
| C2 | Required bindings and secrets are not configured; without them, endpoints answer 503 | Prod Readiness | Worker env | Accounts and checkout unavailable | Configure `RESEARCH_DB`, `ARKEZ_AUTH_URL`, `ARKEZ_AUTH_KEY`, `ARKEZ_STRIPE_TEST_KEY`, `ARKEZ_STRIPE_TEST_WEBHOOK_SECRET`, `ARKEZ_STRIPE_GUIDE_TEST_PRICE`, `ARKEZ_STRIPE_WORKSHOP_TEST_PRICE`, `ARKEZ_RESEND_KEY`, `ARKEZ_DELIVERY_FROM` as Pages secrets/vars |
| C3 | The catch-all `[...ruta]/page.local.tsx` statically imports every view, so every page (Monitor included) downloads about 1.1 MB of uncompressed JS, with recharts at 328 KB | Performance, Structural | `app/prototipos/arkez-integrado/[...ruta]/page.local.tsx` | Slow mobile load; higher INP and TBT | Load heavy views (Explore, Research templates, AiChain, financial charts) with `next/dynamic`, or split them into their own routes |

## Cross-Cutting Concerns

| Concern | Flagged By | Root Cause | Unified Fix |
|---------|-----------|------------|-------------|
| One route file does everything | Structural, Performance, Repo Maintainer | `[...ruta]/page.local.tsx` uses an `if (path === …)` chain and imports every component | A map from route to `dynamic(() => import(...))`; each view gets its own chunk |
| Duplicated header/footer in the markup (root layout plus integrated shell, hidden with CSS) | Design, A11y, Performance | Root layout always renders `SiteHeader/SiteFooter` | Route group with its own layout for the integrated preview, when moving to the public profile |
| Demo data vs. real data | UX, Prod Readiness | Monitor/FX, ledgers and quotes use example figures | Keep the "cifras de ejemplo" labels (now covered by a test); plan real sources behind the Worker (TRM from datos.gov.co, quotes from an API) |

## All Recommendations

| # | Recommendation | Lens | File(s) | Fix |
|---|---------------|------|---------|-----|
| R1 | Rate-limit `POST /api/research/cuenta` (`start`) | Prod Readiness | `scripts/research-account.mjs` | Cloudflare rate limiting rule, about 5/min per IP, on `/api/research/*` |
| R2 | Logout does not revoke the Supabase session (token valid ≤1 h) | Prod Readiness | `research-account.mjs` (`logout`) | Call `POST /auth/v1/logout` with the token before clearing the cookie |
| R3 | The session expires after 1 h with no refresh, so the user has to sign in again | UX | `research-account.mjs` | Keep a `refresh_token` in a second HttpOnly cookie and refresh server-side |
| R4 | A signed but non-JSON payload throws and produces a 503, so Stripe retries for 3 days | Prod Readiness | `research-account.mjs` (`researchPayment`) | `try { JSON.parse } catch { return 400 }` |
| R5 | Monitor/FX: live TRM | UX | `monitor.tsx` | Worker endpoint `/api/fx/trm` with a 1 h cache, falling back to the example figure |
| R6 | Apply the "La edición Arkez" visual direction (after the owner approves it) | Design | integrated CSS | Tokens and components for panels, bubbles and the masthead |
| R7 | Move Monitor strings to i18n keys instead of literal dictionaries | Repo Maintainer | `english-monitor.json` | Medium term: an i18n system based on keys |
| R8 | Electronic invoicing with the DIAN before real charges | Prod Readiness | `docs/arkez-stripe-staging.md` | Stripe's invoice has no tax validity in Colombia; integrate an electronic-invoicing provider |
| R9 | Monitor panel images use `loading="lazy"` with no reserved size in some layouts | Performance | `monitor.tsx` | Already have width/height; make sure `aspect-ratio` is set (done) |
| R10 | English uses translation by text node; the remaining strings are numbers and proper names | DX | `language.tsx` | Fine for staging; migrate to keys for production |

---

# Lens Reports

---

## 1. Design Engineer

**Verdict**: APPROVE WITH CHANGES

**Files reviewed**: `app/prototipos/arkez-integrado/*.css`, `monitor.css`, `arkez-nexacore/experience.css`, `visual-stories/stories.css`.

**Findings**
- The integrated home was reduced from 17 to 11 sections. Duplicates removed: the savings notebook and three repetitions of compound interest. One closing CTA. Title tracking normalised to −0.03/−0.035em.
- Monitor/FX uses the Visual Stories language (cream paper, ink, maroon, teal, mustard, Isa panels with bubbles). It is consistent with the stories, but differs from the navy palette of the rest of the integrated site. That is intentional: it serves as a test of the proposed direction.
- The rest of the site keeps a generic navy-and-glass look (3D renders) that clashes with the comic. Proposal "La edición Arkez" published for approval.

**Visual State Coverage (Monitor)**: default ✔ · data edited ✔ · zero/negative margin (red) ✔ · positive margin (green) ✔ · loss in DIAN ✔ · reset ✔ · dark mode ✖ (the site has no dark mode) · mobile 390 px ✔ with no horizontal overflow.

**Recommendations**: R6. Unify radii and shadows (the shadow `6px 6px 0` used only in Monitor) if the direction is approved. Remove the duplicated header/footer from the DOM.

## 2. UX Engineer

**Verdict**: APPROVE WITH CHANGES

**User Journey Map (Monitor)**: enter from the menu "Explore y Research → Arkez Monitor y FX" → the hero says what it is and that the data are examples → the user edits the TRM and P2P prices → reads a margin and a verdict in plain language → compares 5 routes ranked by USD received → checks gateways and Central Bank obligations → classifies a sale for the DIAN → reads the LLC caveats.

**Findings**
- Every block carries a disclaimer: example figures, educational guide, not advice.
- The arbitrage verdict avoids selling a "free" gain. It explains counterparty and bank-freeze risk.
- The 1 h session (R3) will frustrate Research users.
- The arbitrage cycle is computed but not reverse-explained (USDT→COP). A note was added.

**Interaction consistency**: numeric fields with units; reset button; no submit; instant results. ✔

## 3. Frontend Engineer

**Verdict**: APPROVE

- `monitor.tsx` is a client component; data live in `monitor-data.ts`; `useMemo` for ranking; inputs are controlled with `Number(...) || 0`.
- Bug found and fixed: `style={{width}}` violated the CSP (`style-src 'self'`) and produced 5 console errors. Replaced with `<progress>`. Console now has 0 errors.
- Typecheck 0 errors. Static build OK. The route is included in `generateStaticParams`.

**Recommendations**: clamp negative values in inputs (`min=0`); format numbers inside the inputs (thousands separators) to make large amounts readable.

## 4. Backend Engineer

**Skipped** — no Rust/Tauri. The Worker and D1 are covered in lenses 5 and 7.

## 5. Structural Engineer

**Verdict**: APPROVE WITH CHANGES

**Dependency map**: `[...ruta]/page.local.tsx` imports about 25 modules (Explore, Research, AiChain, Ecosystem, Foundations, Checkout, Monitor…). The `routes.ts` → `shell.tsx` → `layout.tsx` boundary stays clean. The `.local.tsx` profile keeps everything out of the public build (verified: the indexable build has no `/prototipos/arkez-integrado/monitor/`).

**Issue**: the catch-all is a single point of coupling (C3).

## 6. Repo Maintainer

**Verdict**: APPROVE WITH CHANGES

**Convention compliance**: integrated-site components use the `.local.tsx` / `routes.ts` pattern ✔ · new route registered in `researchRoutes` and in the export test ✔ · tests in `node:test` ✔ · CSS per module imported in the layout ✔.
**Reuse**: Monitor reuses images from `visual-stories/escenas` and `container-shell`.
**Recommendations**: R7. A brief README for Monitor. Keep `entrega/` out of git (done via `.git/info/exclude`).

## 7. Production Readiness

**Verdict**: APPROVE for staging · NEEDS REWORK for production (C1, C2)

**Failure Mode Analysis**

| Point | Failure | Current behaviour | Assessment |
|---|---|---|---|
| Missing secrets | env not configured | 503 `accounts-unavailable` / `checkout-unavailable` | ✔ fails closed |
| Stripe webhook | bad signature or old timestamp (>300 s) | 400 | ✔ |
| Stripe webhook | duplicate event | `INSERT OR IGNORE` + `sent_at` + Resend `Idempotency-Key` | ✔ tested |
| Stripe webhook | livemode true | ignored (`livemode !== false`) | ✔ test mode forced |
| Stripe webhook | non-JSON payload with a valid signature | exception → 503 → retries | ⚠ R4 |
| Invoice not yet created | `invoice-pending` 503 | Stripe retries | ✔ |
| Resend down | `delivery-retry` 503 | retry; manual review after 23 h | ✔ documented |
| Supabase down | 8 s timeout → 503 | ✔ |
| OTP spam | depends on Supabase limits | ⚠ R1 |
| Logout | token stays valid ≤1 h | ⚠ R2 |
| Story claims | reservation with 5-minute TTL, released on failure | ✔ tested |
| Cookie | `__Host-`, Secure, HttpOnly, SameSite=Lax | ✔ |
| CSRF | strict `Origin` check plus JSON Content-Type | ✔ |

**Environment checklist (missing — owner's credentials)**
- [ ] D1 `RESEARCH_DB` with `0001.sql` and `0002.sql` applied
- [ ] Supabase: `ARKEZ_AUTH_URL`, `ARKEZ_AUTH_KEY` (publishable key), OTP template with `{{ .Token }}`
- [ ] Stripe Sandbox: `ARKEZ_STRIPE_TEST_KEY` (sk_test/rk_test), `ARKEZ_STRIPE_TEST_WEBHOOK_SECRET`, USD 5 and USD 10 prices
- [ ] Resend: verified domain, `ARKEZ_RESEND_KEY`, `ARKEZ_DELIVERY_FROM`
- [ ] Cloudflare Pages: access to deploy the branch to a preview environment
- [ ] Repo: access to `jmarquezg2004/arkez-invest` from this session (not attached)

**Status by flow**

| Flow | Implemented | Tested locally | Verified in homologation | Verified in production |
|---|---|---|---|---|
| Integrated home (polish) | ✔ | ✔ | ✖ | ✖ |
| EN for Explore/Research | ✔ | ✔ | ✖ | ✖ |
| News without political filter for Trump/Biden | ✔ | ✔ | ✖ | ✖ |
| Arkez Monitor y FX | ✔ (demo data) | ✔ | ✖ | ✖ |
| Supabase OTP | ✔ | ✔ (mock) | ✖ | ✖ |
| Stripe Checkout + webhook | ✔ | ✔ (mock, signed HMAC) | ✖ | ✖ |
| Delivery via Resend | ✔ | ✔ (mock) | ✖ | ✖ |

## 8. DX Engineer

**Verdict**: APPROVE

**Developer journey**: `npm run build` → `npm test` → `npm run preview`, documented. Errors are short machine codes (`account-required`, `checkout-unavailable`, `delivery-review`) and easy to correlate.
**Recommendations**: a `.dev.vars.example` file listing variable names without values; a `npm run test:research` script for the payment suite alone.

## 9. Performance Engineer

**Verdict**: APPROVE WITH CHANGES

**Resource budget (measured, desktop, local preview, uncompressed)**

| Page | Requests | Total | JS | Images | LCP (local) |
|---|---|---|---|---|---|
| Home | 26 | 1,768 KB | 1,128 KB | 239 KB | 152 ms |
| Monitor | 25 | 1,773 KB | 1,144 KB | 318 KB | 116 ms |
| Research | 30 | 1,854 KB | 1,144 KB | 344 KB | 128 ms |
| Explore | 31 | 1,841 KB | 1,144 KB | 312 KB | 128 ms |

**Hot path**: every page loads the same about 1.1 MB of JS. The largest chunk (328 KB, about 96 KB gzip) is recharts, which Monitor does not use. That is C3. Local LCP is good, but on mid-range mobile over 4G the JS will dominate TBT.

## 10. Accessibility Engineer

**Verdict**: APPROVE

**Keyboard walkthrough (Monitor)**: skip link ✔ → menu (`details/summary`) ✔ → every input has an associated `<label for>` ✔ → reset button ✔ → table in a scrollable container ✔ → visible focus with a mustard outline ✔.
**ARIA checklist**: 1 `h1` per page ✔ · 0 images without `alt` ✔ · 0 inputs without a label ✔ · `aria-labelledby` on sections ✔ · `<progress>` with `aria-label` ✔. The links "without a name" detected belong to closed menus (false positive).
**Recommendations**: announce result changes (`aria-live="polite"` on the verdict); check the contrast of `--mx-muted` on cream (about 6.9:1, passes AA).
