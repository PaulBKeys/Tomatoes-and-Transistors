# Tomatoes & Transistors

**Live Site:** [tomatoesandtransistors.com](https://tomatoesandtransistors.com/)

Welcome to the source code for **Tomatoes & Transistors**, the personal workshop, networking lab showcase, and zero-framework web dashboard of **Paul Keys**.

I started tinkering with computers back in the 1980s (soldering a keyboard onto a Sinclair ZX81, writing GW-BASIC and Pascal), worked on fighter jet avionics in the early '90s, spent 15 years turning wrenches as a diesel mechanic, and repaired hardware at Zebra Technologies before returning to college full-time for Networking at Dyersburg State Community College. This site brings my hardware, networking, web development, digital art, and indoor gardening worlds together under one roof.

## Hosting, Security & Edge Architecture
- **Cloudflare Pages + GitHub Auto-Deploy:** Pushing to `main` updates this public GitHub repository and automatically deploys to Cloudflare Pages with **Full (strict) TLS**, a **www-to-apex 301 redirect**, custom `404.html` handling, and **5/5 HTTP security headers** configured via `_headers` (`Strict-Transport-Security`, HTTP `Content-Security-Policy` with `frame-ancestors 'none'`, `Referrer-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Permissions-Policy`).
- **5-Route Hardened Cloudflare Worker (`patch-agent`):** Front-door `403` Origin-gated edge gateway with encrypted Cloudflare Secrets powering `/api/ping` (POP latency probe), `/api/rss` (30-min edge-cached RSS aggregator), `/api/rdap` (IANA RDAP WHOIS proxy), `/api/headers` (SSRF-hardened HTTP timing & security-header inspector), and `POST /` (Tavily Web RAG + Gemini AI).

## What's Under the Hood
Zero frameworks and zero build steps, built cleanly in vanilla HTML, CSS, and JavaScript:

- **4-Band Work-First Hardware Layout:** Full-bleed sticky command bar with custom transparent tomato-transistor mark, `RESUME ↗` and `GET IN TOUCH` primary CTAs, `ASK PATCH`, dark and Field Manual light themes, `IBM Plex Sans` / `IBM Plex Mono` / `Teko` typography, sharp rectangular hardware controls, and a static workshop audio footer that pins sticky only while playing.
- **5-Tab Browser Net Tools Bench (WHOIS Default):** Opens on multi-registry RDAP **WHOIS** by default (`.com`, `.org`, `.io`, `.au`, `.co`, `.us`, `.uk`, `.dev`, `.xyz`, etc.) and includes Cloudflare DoH **DNS** (`A`, `AAAA`, `MX`, `TXT`, `NS` + DNSSEC `AD` status), an SSRF-hardened Edge **HTTP** TTFB & security-header inspector with full-policy copy/expand support, an RFC 3021/1918-aware IPv4 **SUBNET** calculator, and GeoIP/BGP ASN **IP** lookup.
- **Equal 3-Column Live Telemetry & Home Net Lab:** Real-time GitHub commit/language telemetry, on-demand visitor WAN IP lookup + live Cloudflare POP latency sparkline & throughput tester, and an interactive **Home Net Lab (`IN PROGRESS`)** topology card wired to live `SUBNET` and `EDGE PING` actions.
- **PATCH Edge AI Drawer:** Side-docked workshop assistant combining instant local gardening & networking notes with the `patch-agent` Cloudflare Worker powering Tavily Web RAG and Gemini AI.
- **Off the Clock: Ambient Feed & Archives Hub:** Looping 4-node workshop CRT video bay (`01–04` with on-demand `1080p` Theater Mode) paired with a 4-tab switcher featuring 28 archived early-2000s Terragen/Bryce/Apophysis renders, Cleveland Museum of Art CC0 pieces, and edge-cached Grow & Tech RSS feeds.

## Project Structure
```text
├── index.html                           # Main page, semantic bands, strict CSP, PATCH drawer & modals
├── resume.html                          # Printable, privacy-safe public web resume (strict CSP)
├── 404.html                             # Custom dark-obsidian 404 route (strict CSP)
├── _headers                             # Cloudflare Pages 5/5 HTTP security headers
├── css/
│   └── style.css                        # Design tokens, dark/light themes & responsive grid
├── js/                                  # Native ES6 Modules (zero frameworks / zero build)
│   ├── app.js                           # Entrypoint wiring UI, media, nettools, archives, telemetry & PATCH
│   ├── theme-boot.js                    # Pre-paint dark/light theme initializer
│   ├── resume.js                        # Print & theme controls for resume.html
│   ├── config.js                        # Endpoints, project slides, Net Lab nodes & art catalog
│   ├── utils.js                         # HTML escaping, safeUrl validator, timeouts & clipboard
│   ├── ui.js                            # Command bar, modal focus traps, drawer, theme & a11y
│   ├── media.js                         # Case Study modal, Ambient videos & YouTube audio deck
│   ├── nettools.js                      # 5-tab WHOIS-default RDAP, DoH DNS, HTTP Headers, CIDR & IP bench
│   ├── archives.js                      # 4-tab ART/CMA/GROW/TECH hub & RSS/CMA loaders
│   ├── telemetry.js                     # GitHub stats, WAN ping trace & Home Net Lab hooks
│   └── patch.js                         # PATCH local ROM, Cloudflare Worker AI & session log
├── media/                               # Web-optimized 540p ambient loops + on-demand 1080p HD loops
├── images/
│   ├── site/                            # Hero banner, portraits, bar logo & PATCH avatar
│   ├── projects/                        # Cloudflare Worker, dual-view & backend case-study screenshots
│   ├── feeds/                           # Video poster frames & fallback artwork for Grow/Tech RSS
│   └── art/                             # 28 archived Terragen / Bryce / Apophysis pieces
└── site.webmanifest + favicons          # Root browser/PWA icons
```

---
*Built by Paul Keys. Open to IT, Networking, Hardware Support, and Technical QA roles.*
