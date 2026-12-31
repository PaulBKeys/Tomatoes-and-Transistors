/* ==========================================================================
   TOMATOES & TRANSISTORS // V62.4 SITE CONFIGURATION
   ========================================================================== */
export const SITE_CONFIG = {
  contact: {
    email: 'paul@tomatoesandtransistors.com'
  },

  audio: {
    playlistId: 'PLSebMVy5d6tw',
    playlistUrl: 'https://music.youtube.com/playlist?list=PLSebMVy5d6tw&si=uvTjkJjl_xY5oSMp&drli=1'
  },

  network: {
    pingEndpoint: 'https://patch-agent.ashtreyhead.workers.dev/api/ping',
    rssEndpoint: 'https://patch-agent.ashtreyhead.workers.dev/api/rss',
    speedEndpoint: 'https://speed.cloudflare.com/__down',
    lookupTimeoutMs: 7000,
    speedTimeoutMs: 12000
  },

  timings: {
    projectThumbCycleMs: 24000,
    gardenCycleMs: 18000,
    cacheTtlMs: 30 * 60 * 1000
  },

  storageKeys: {
    theme: 'tt_site_theme_v1',
    dailyFeed: 'tt_edge_rss_pool_v4',
    github: 'tt_github_telemetry_v5',
    museumArt: 'tt_museum_art_pool_v4'
  },

  netlabNodes: {
    ws1: {
      head: 'WORKSTATIONS \u00B7 VLAN 20 \u00B7 192.168.20.10/24',
      detail: 'Planned CAT6 access ports (WS-01 & WS-02): ALLOW -> WAN, isolated from VLAN 30.',
      traces: ['lan'],
      cidr: '192.168.20.10/24',
      actionLabel: 'LOAD IN SUBNET \u2191'
    },
    ws2: {
      head: 'LAB SANDBOX \u00B7 VLAN 30 \u00B7 192.168.30.50/24',
      detail: 'Planned isolated packet-capture & ACL VLAN: DENY -> VLAN 10/20, WAN-only egress.',
      traces: ['lan'],
      cidr: '192.168.30.50/24',
      actionLabel: 'LOAD IN SUBNET \u2191'
    },
    switch: {
      head: 'MANAGED SWITCH \u00B7 VLAN 10 \u00B7 192.168.10.2/24',
      detail: 'Planned 802.1Q trunking, port mirroring & tagged VLAN 10/20/30 segmentation.',
      traces: ['lan', 'uplink'],
      cidr: '192.168.10.2/24',
      actionLabel: 'LOAD IN SUBNET \u2191'
    },
    router: {
      head: 'EDGE ROUTER \u00B7 1 GBPS FIBER WAN',
      detail: 'Inter-VLAN routing gateway, DHCP/DNS resolver & 802.1Q fiber WAN uplink.',
      traces: ['uplink'],
      pingAction: true,
      actionLabel: 'PING CF EDGE \u21BB'
    }
  },

  github: {
    repoLabel: 'PaulBKeys / Tomatoes-and-Transistors',
    repoUrl: 'https://github.com/PaulBKeys/Tomatoes-and-Transistors',
    apiBase: 'https://api.github.com/repos/PaulBKeys/Tomatoes-and-Transistors',
    commitLimit: 10,
    defaultLangSplit: { html: 18, css: 40, js: 42 },
    fallbackCommits: [
      {
        dateStr: 'Today',
        hash: '3f3c4b1',
        msg: 'Delete CNAME after Cloudflare Pages cutover',
        author: 'PaulBKeys',
        url: 'https://github.com/PaulBKeys/Tomatoes-and-Transistors'
      },
      {
        dateStr: 'Today',
        hash: '9d5d5cc',
        msg: 'SHOP_V62.3: default Net Tools to WHOIS, Cloudflare lead card, transparent bar logo, expandable CSP, 5/5 _headers',
        author: 'PaulBKeys',
        url: 'https://github.com/PaulBKeys/Tomatoes-and-Transistors'
      },
      {
        dateStr: 'Today',
        hash: '2d5b671',
        msg: 'SHOP_V62.2: multi-TLD RDAP, Net Tools fixes, and strict CSP across all pages',
        author: 'PaulBKeys',
        url: 'https://github.com/PaulBKeys/Tomatoes-and-Transistors'
      }
    ]
  },

  patch: {
    endpoint: 'https://patch-agent.ashtreyhead.workers.dev/',
    timeoutMs: 18000,
    openers: [
      {
        prompt: "> PATCH // DON'T PANIC",
        html: '<p>In the beginning, the garden was planted. This has made a lot of people very happy and been widely regarded as a good move.</p><p>I handle quick heirloom tomato and networking lookups locally, plus live Edge AI for everything else. Ask away.</p>'
      },
      {
        prompt: '> PATCH // BENCH WARM',
        html: "<p>I have a brain the size of a Cloudflare Edge node, and they have me troubleshooting heirloom tomatoes and subnet masks. Frankly, I don't mind.</p><p>Ask about soil pH, blossom end rot, CIDR ranges, or whatever's on your mind today.</p>"
      },
      {
        prompt: '> PATCH // IMPROBABILITY DRIVE',
        html: '<p>The chances of a tomato plant thriving without someone checking the soil pH are approximately 3,720 to 1, though nobody has bothered to tell the tomatoes.</p><p>Local workshop notes and live Edge AI are both online. What are we troubleshooting?</p>'
      },
      {
        prompt: '> PATCH // COFFEE: NOMINAL',
        html: "<p>Most of the universe is mostly empty space, much like this terminal before you type something into it. Let's fix that.</p><p>I keep instant gardening and networking notes in local ROM, and route everything else to the Edge. Fire away.</p>"
      },
      {
        prompt: '> PATCH // WORKSHOP WATCH',
        html: '<p>Time is an illusion. A misconfigured subnet mask, however, is a remarkably stubborn bit of math that your router will hold a grudge over.</p><p>Ask me anything, from heirloom tomatoes and houseplants to networking, code, and hardware.</p>'
      },
      {
        prompt: '> PATCH // STANDING BY',
        html: "<p>Somewhere in the uncharted backwaters of a dark-mode CSS grid sits a small, overly polite workshop computer. That would be me.</p><p>Local gardening &amp; networking notes are warm and the Cloudflare Edge uplink is live. What's on the bench today?</p>"
      }
    ],
    replies: [
      "<strong>BENCH NOTE:</strong> Edge uplink is offline right now. Local ROM is still online. Try asking about <em>tomato soil pH</em>, <em>blossom end rot</em>, <em>watering</em>, or <em>CIDR subnets</em>.",
      "<strong>WORKSHOP QUIP:</strong> Edge link timed out, falling back to local notes (tomatoes, soil pH, watering, and networking basics). Try again in a moment.",
      "<strong>BENCH SCAN:</strong> Couldn&rsquo;t reach the Cloudflare Worker. Local helper is still online. Try <em>&ldquo;soil pH&rdquo;</em>, <em>&ldquo;blossom end rot&rdquo;</em>, or <em>&ldquo;subnet mask&rdquo;</em>."
    ]
  },

  projects: [
    {
      tag: 'CLOUDFLARE // HARDENED EDGE GATEWAY',
      title: 'patch-agent: Cloudflare Worker Gateway & Encrypted Secrets',
      desc: 'Hardened serverless edge gateway powering 5 production routes (/api/ping, /api/rss, /api/rdap, /api/headers, POST /) with encrypted Secrets, front-door 403 Origin gating, SSRF blocking, JSON (415), and 12 KB body (413) gates.',
      pills: ['Cloudflare Workers', 'Front-Door 403 Gate', 'SSRF Protection', '30m Edge RSS Cache', 'Encrypted Secrets'],
      notes: 'Security: Eliminated all public CORS proxies and kept 10 RSS feed URLs + API keys strictly server-side with nosniff, X-Frame-Options: DENY, Referrer-Policy: no-referrer, and HTTPS citation normalization.',
      img: 'images/projects/cloudflare_Thumb.png?v=3'
    },
    {
      tag: 'SOURCE CODE // MODULAR ES6',
      title: 'Tomatoes & Transistors: Architecture & Debugging',
      desc: 'Architected in modular vanilla JavaScript (config, utils, ui, media, nettools, archives, telemetry, patch), coordinating live REST APIs, a 5-tool Net Tools bench opening on WHOIS by default, HUD modals, and media syncing with zero dependencies.',
      pills: ['Vanilla JS (ES Modules)', 'WHOIS-Default Net Tools', '5-Route CF Worker', 'DOM State & A11y'],
      notes: 'Architecture: Strict URL sanitization, modal keyboard focus traps, AbortController fetch timeouts, and localStorage fallbacks so every card stays responsive even when third-party feeds stall.',
      img: 'images/projects/VS_Dual.png?v=4'
    },
    {
      tag: 'GITHUB + CF PAGES // AUTO-DEPLOY & TELEMETRY',
      title: 'Tomatoes & Transistors: Cloudflare Pages, GitHub Repo & DNS',
      desc: 'Public GitHub repository tracking continuous commits across HTML, CSS, and modular ES6 JavaScript, powering automatic Cloudflare Pages deployments alongside the live GitHub REST API commit and language telemetry card.',
      pills: ['Cloudflare Pages', 'GitHub Auto-Deploy', 'Full (strict) TLS', '5/5 Security Headers', '301 www Redirect'],
      notes: 'Deployment: Pushing to main updates GitHub and auto-deploys to Cloudflare Pages with Full (strict) TLS, www-to-apex 301 redirect, custom 404.html, and 5/5 HTTP security headers (HSTS, CSP, Referrer-Policy, X-Content-Type-Options: nosniff, X-Frame-Options: DENY, Permissions-Policy).',
      img: 'images/projects/Github_thumb.png?v=2'
    },
    {
      tag: 'DUAL VIEW // LIVE DASHBOARD & ES6 CODE',
      title: 'Tomatoes & Transistors: Dual-View Live Development',
      desc: 'Side-by-side architecture pairing the telemetry & diagnostics dashboard with modular native ES6 utilities, dialing in 5/5 HTTP security headers, strict script CSP, DOMParser sanitization, and HTTPS-enforced URL safety.',
      pills: ['HTML5 / CSS Grid', 'Native ES6 Modules', '5/5 HTTP Headers', '81% Smaller Media', 'Zero Dependencies'],
      notes: 'Workflow: Iterated live with zero build steps, strict Content Security Policy across all pages, 81% video compression + poster frames, and 0px horizontal overflow across desktop, tablet, and mobile.',
      img: 'images/projects/Site_VS_Dual.png?v=5'
    },
    {
      tag: 'EDGE RAG // TAVILY + GEMINI PIPELINE',
      title: 'PATCH Edge AI: Live Tavily Web RAG & Slide-Push Terminal',
      desc: 'End-to-end retrieval-augmented generation pipeline connecting the unblurred slide-push PATCH terminal to Tavily live web search and Gemini 3.5 Flash-Lite, returning grounded prose with clickable HTTPS WEB: citations.',
      pills: ['Tavily Web RAG', 'Gemini 3.5 Flash-Lite', 'HTTPS Citations', '8-Turn Memory', 'Zero Key Exposure'],
      notes: 'Pipeline: Local ROM resolves instant gardening, resume, and Net Lab lookups in-browser; open-ended questions route over HTTPS JSON to Cloudflare Edge -> Tavily Search -> Gemini synthesis.',
      img: 'images/projects/Edge_RAG_Pipeline.png?v=1'
    },
    {
      tag: 'CODE // DUAL ES6 MODULES',
      title: 'Modular Client Code: PATCH AI & 3-Tier Edge Telemetry',
      desc: 'Side-by-side walkthrough of two core ES6 modules: js/patch.js (HTML-escaped prose rendering + safeUrl WEB: citation chips) paired with js/telemetry.js (3-tier Cloudflare POP ping failover & sparkline engine).',
      pills: ['Native ES6 Modules', 'XSS-Safe Rendering', 'AbortController Timeouts', '3-Tier Ping Failover', 'Zero Build Step'],
      notes: 'Resilience: Every external fetch uses bounded timeouts and clean fallbacks (Cloudflare Worker /api/ping -> speed.cloudflare.com -> Network Information API RTT) so the dashboard never stalls.',
      img: 'images/projects/Dual_ES6_Code.png?v=1'
    }
  ],

  artCategories: {
    landscape: {
      tag: 'TERRAGEN + PS',
      cardDesc: 'Early 2000s Terragen landscape render with hand-painted Photoshop detail.',
      modalDesc: 'Early 2000s landscape rendered in Terragen and hand-detailed in Photoshop.'
    },
    sig: {
      tag: 'PS / BRYCE',
      cardDesc: 'Early 2000s forum signature crafted with Photoshop and Bryce.',
      modalDesc: 'Early 2000s forum signature created using a mix of Photoshop and Bryce.'
    },
    fractal: {
      tag: 'APOPHYSIS',
      cardDesc: 'Early 2000s flame fractal generated in Apophysis.',
      modalDesc: 'Early 2000s algorithmic flame fractal rendered in Apophysis.'
    }
  },

  artItems: [
    { file: 'angry.jpg', type: 'sig', title: 'Angry' },
    { file: 'bell.jpg', type: 'sig', title: 'Ma Bell' },
    { file: 'cansig5.jpg', type: 'sig', title: 'Can: And So It Begins' },
    { file: 'close1.jpg', type: 'sig', title: 'Closeboy39' },
    { file: 'cross3.gif', type: 'sig', title: 'Cross Death' },
    { file: 'elkong.jpg', type: 'sig', title: 'El Kong' },
    { file: 'eltigre.jpg', type: 'sig', title: 'El Tigre' },
    { file: 'evel2.jpg', type: 'sig', title: 'Evelgirl' },
    { file: 'Grimstone_by_ashtreyhead.jpg', type: 'landscape', title: 'Grimstone' },
    { file: 'Lanigan__s_Bluff_by_ashtreyhead.jpg', type: 'landscape', title: "Lanigan's Bluff" },
    { file: 'limestone-peak1.jpg', type: 'landscape', title: 'Limestone Peak 1' },
    { file: 'Lone_Pools_by_ashtreyhead.jpg', type: 'landscape', title: 'Lone Pools' },
    { file: 'lusty.gif', type: 'sig', title: 'Lusty Luke' },
    { file: 'Messiah_by_ashtreyhead.jpg', type: 'landscape', title: 'Messiah' },
    { file: 'Mustang_Gulch_by_ashtreyhead.jpg', type: 'landscape', title: 'Mustang Gulch' },
    { file: 'peewee_1.jpg', type: 'sig', title: 'Pee Wee' },
    { file: 'pray.jpg', type: 'sig', title: 'Pray For Death' },
    { file: 'Revereb_by_ashtreyhead.jpg', type: 'fractal', title: 'Reverb' },
    { file: 'rogues.jpg', type: 'sig', title: 'Rogues' },
    { file: 'seal2.jpg', type: 'sig', title: 'Sealteam' },
    { file: 'thievesavitest1.jpg', type: 'sig', title: 'Thieves' },
    { file: 'thunder.jpg', type: 'sig', title: 'Thunder' },
    { file: 'tiger1eyes.gif', type: 'sig', title: 'TigerTooth' },
    { file: 'trillian_by_ashtreyhead.jpg', type: 'landscape', title: 'Trillian' },
    { file: 'turningtospring.jpg', type: 'landscape', title: 'Turning to Spring' },
    { file: 'Valerai_by_ashtreyhead.jpg', type: 'landscape', title: 'Valerai' },
    { file: 'wally.jpg', type: 'sig', title: 'Wal-Mart' },
    { file: 'Xaivier_by_ashtreyhead.jpg', type: 'landscape', title: 'Xaivier' }
  ],

  gardenFeeds: [
    {
      num: '01',
      title: 'Ambient Feed \u00B7 Node 01',
      heading: 'Canopy Feed 01: Subterranean Cavern Sector',
      desc: 'Deep-rock vault cultivation array with automated trellis tracking and pressurized atmospheric misting.',
      video: 'media/growroom_2.mp4',
      hdVideo: 'media/hd/growroom_2_hd.mp4',
      poster: 'images/feeds/poster_01.jpg'
    },
    {
      num: '02',
      title: 'Ambient Feed \u00B7 Node 02',
      heading: 'Server Core 02: Mainframe & Network Uplink',
      desc: 'Subterranean server corridor running routing arrays, sensor logging, and automated telemetry.',
      video: 'media/serverroom_1.mp4',
      hdVideo: 'media/hd/serverroom_1_hd.mp4',
      poster: 'images/feeds/poster_02.jpg'
    },
    {
      num: '03',
      title: 'Ambient Feed \u00B7 Node 03',
      heading: 'Canopy Feed 03: Lower Aisle Hydro Array',
      desc: 'Secondary cavern growth chamber monitoring high-density foliage and nutrient irrigation lines.',
      video: 'media/growroom_3.mp4',
      hdVideo: 'media/hd/growroom_3_hd.mp4',
      poster: 'images/feeds/poster_03.jpg'
    },
    {
      num: '04',
      title: 'Ambient Feed \u00B7 Node 04',
      heading: 'Reactor Sub-Level 04: Power & Cooling Sector',
      desc: 'Heavy-duty mechanical turbines and high-pressure steam cooling infrastructure.',
      video: 'media/steamroom.mp4',
      hdVideo: 'media/hd/steamroom_hd.mp4',
      poster: 'images/feeds/poster_04.jpg'
    }
  ],

  growFallbackPool: [
    {
      category: 'grow',
      source: 'EPIC GARDENING',
      title: 'Soil Perlite Ratios, Fabric Pots & Root Zone Drainage Guide',
      desc: 'How breathable containers and proper aeration amendments keep heirloom tomato roots healthy and prevent waterlogging.',
      link: 'https://www.epicgardening.com/',
      img: 'images/feeds/livinggarden.jpg'
    },
    {
      category: 'grow',
      source: 'HOMESTEAD & CHILL',
      title: 'Pruning Indeterminate Tomatoes: Trellising, Suckers & Airflow',
      desc: 'Opening up lower foliage for better airflow and directing plant energy toward strong trusses and ripening fruit.',
      link: 'https://homesteadandchill.com/',
      img: 'images/feeds/livinggarden2.jpg'
    },
    {
      category: 'grow',
      source: 'PLANET NATURAL',
      title: 'Organic Pest Control: Beneficial Insects for Vegetable Gardens',
      desc: 'Natural garden strategies to keep aphids, hornworms, and whiteflies off your tomatoes and houseplants.',
      link: 'https://www.planetnatural.com/',
      img: 'images/feeds/mock4.jpg'
    }
  ],

  techFallbackPool: [
    {
      category: 'tech',
      source: 'HACKADAY',
      title: 'Building Custom Environmental Telemetry Nodes & Retro Hardware Mods',
      desc: 'From 8-bit Sinclair ZX81 keyboard conversions to modern microcontroller sensor arrays and automated relays.',
      link: 'https://hackaday.com/',
      img: 'images/feeds/server.jpg'
    },
    {
      category: 'tech',
      source: 'SERVETHEHOME',
      title: 'Quiet Home Lab Server Builds, Wake-on-LAN Automation & Power Efficiency',
      desc: 'Configuring headless nodes, remote packet wake triggers, and low-wattage 24/7 home lab clusters.',
      link: 'https://www.servethehome.com/',
      img: 'images/feeds/server2.jpg'
    },
    {
      category: 'tech',
      source: 'ARS TECHNICA',
      title: 'Cloud Infrastructure, Distributed Compute & Next-Gen Networking Protocols',
      desc: 'Inside the hardware architectures powering modern distributed computing and local edge servers.',
      link: 'https://arstechnica.com/',
      img: 'images/projects/VS_thumb1.png'
    }
  ]
};
