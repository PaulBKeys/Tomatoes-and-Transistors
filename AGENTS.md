# Tomatoes & Transistors — Workspace Setup

This file keeps project preferences and workspace context ready for future Antigravity sessions.

## Project Identity & Endpoints
- **Site Name:** Tomatoes & Transistors (`https://tomatoesandtransistors.com/`)
- **Owner:** Paul Keys (`PaulBKeys`)
- **GitHub Repository:** `https://github.com/PaulBKeys/Tomatoes-and-Transistors` (GitHub Pages from `main` branch)
- **Cloudflare Worker (Edge Gateway):** `patch-agent` (`https://patch-agent.ashtreyhead.workers.dev/`) — routes:
  - `POST /` — PATCH Edge AI (`gemini-3.5-flash-lite`) + hidden Tavily full-web RAG search with clickable `WEB:` source citations (secrets `GEMINI_API_KEY` and `TAVILY_API_KEY` stored encrypted in Cloudflare Workers Secrets; never hardcoded)
  - `GET /api/ping` — low-latency Cloudflare POP ping (`colo` readout for `LATENCY TRACE`)
  - `GET /api/rss?category=grow|tech` — 30-min edge-cached RSS news aggregator (10 feed URLs hidden server-side; zero public CORS proxies in client code)
- **Analytics & Search:**
  - Cloudflare Web Analytics (cookie-free beacon wired into `index.html`, `resume.html`, `404.html`)
  - Google Search Console: `https://search.google.com/search-console?resource_id=sc-domain:tomatoesandtransistors.com`
- **Direct Contact Email:** `ashtreyhead@gmail.com` (keep as-is — OG 2006 email!)

## Design System & UX Guardrails
- **Core Stack:** Zero-framework static site (`index.html`, `resume.html`, `404.html`, `css/style.css`, native ES modules in `js/app.js`, `config.js`, `utils.js`, `ui.js`, `media.js`, `archives.js`, `telemetry.js`, `patch.js`). Keep dependencies at zero.
- **Typography:** `Teko` (hero display), `IBM Plex Sans` (UI/body), `IBM Plex Mono` (telemetry/headers/buttons). Avoid sub-10px mono labels so Windows rendering stays crisp.
- **Button Language:** Globalized razor-sharp hardware rectangles (`--radius-btn: 2px`) with `1px` machined hairline borders across all surfaces, drawers, and modals. No rounded pill buttons.
- **Layout Structure:**
  - Full-bleed sticky top command bar (`HOME · PROJECTS · GROWTH · ARCHIVES · RESUME ↗` + `ASK PATCH` + `GET IN TOUCH` + theme toggle) + fixed bottom YouTube audio dock.
  - Band 1 (`294px` desktop): Pure Hero banner (`HeroBan.jpg`, unified monochrome tagline, static non-clickable identity strip `Paul Keys • OPEN TO WORK` / `Networking • Hardware • Ex-Avionics`) + dedicated Emerald Green Live Ambient Feed window (`01–04` node switcher, 81%-compressed MP4s + instant poster frames).
  - Band 2: 3-column portfolio row (`Featured Project`, interactive `Home Net Lab` with generic OPSEC-safe labels `WORKSTATION 01`/`WORKSTATION 02`/`MANAGED SWITCH`/`EDGE ROUTER` and RFC 1918 private subnets only, `Capabilities` with 3 color-tinted hardware SVG icons).
  - Band 3: Live Git & Network Telemetry (with monochrome header icons & Cloudflare POP ping sparkline) + 4-tab Archives/Culture Hub (`ART`, `CMA`, `GROW`, `TECH`). No redundant bottom contact strip above the audio dock.
  - **PATCH Drawer:** Slide-push side dock on desktop (`> 1080px`, live unblurred interactive page alongside it), slide-over drawer on tablet/mobile (`<= 1080px`).
  - **Modals:** Unified sleek matte obsidian shells across all 8 popups, including redesigned **About Paul Keys** dossier modal.
- **Privacy & OPSEC Guardrails:** Never publish phone numbers, street addresses, DSCC student emails, ISP names, personal PC names, public IPs, or API keys in client code or Git. Keep all API keys strictly in Cloudflare Secrets.

## Local Live Preview
- Node.js and Python are not required; use a lightweight local PowerShell `HttpListener` live-reload server on `http://localhost:8080/` (localhost-only, read-only `GET`/`HEAD`, blocking dotfiles like `.git`) when previewing edits live.
- Useful tabs to open side-by-side in Antigravity:
  1. Live preview: `http://localhost:8080/`
  2. GitHub repo: `https://github.com/PaulBKeys/Tomatoes-and-Transistors`
  3. Cloudflare Workers dashboard: `https://dash.cloudflare.com/` (`patch-agent`)
  4. Google Search Console: `https://search.google.com/search-console?resource_id=sc-domain:tomatoesandtransistors.com`

## Google Drive Backups
- **Active repo stays local** (`c:\Users\ashtr\Desktop\Project\Tomatoes-And-Transistors`) so `.git` never hits cloud-sync conflicts; old unused local assets live in `c:\Users\ashtr\Desktop\Project\Tomatoes-And-Transistors-Archive`.
- **Drive Backup Folder:** `Tomatoes & Transistors Backups` (Folder ID: `1uRsGZb39BDPrKpzwUOhyJrYheLDXKLwW`) on `ashtreyhead@gmail.com`.
- **Backup Workflow:** After major edits or on request ("back it up to Drive"), zip the entire project excluding `.git` as `Tomatoes-and-Transistors_V<version>_<YYYY-MM-DD>.zip` in scratch and upload via `gdrive mutate upload <zip> --parent 1uRsGZb39BDPrKpzwUOhyJrYheLDXKLwW`.

